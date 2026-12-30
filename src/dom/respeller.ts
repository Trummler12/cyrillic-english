import { matchCase, type Spelling } from '../engine/transliterate.ts';
import { judgeBlock } from '../lang/detect.ts';
import { allReadings, CAPITAL } from '../lang/dictionary.ts';
import { RULES } from '../lang/rules.ts';
import { findWords, isAcronym, type Word } from '../lang/words.ts';
import type { Language } from '../shared/catalog.ts';
import type { Pronunciations } from '../shared/messages.ts';
import { type Block, collectBlocks, declaredLanguage } from './blocks.ts';
import { isSkipped, type Scope } from './parts.ts';
import { type Holder, isShadowRoot, parentOf, type Tree } from './trees.ts';
import { Renderer, type Replacement, type Tints } from './renderer.ts';

export interface RespellerOptions {
  /** The languages whose words are respelled. */
  languages: readonly Language[];
  /** Rejects when the dictionary cannot be reached, as opposed to a word it lacks. */
  lookup: (language: Language, words: string[]) => Promise<Pronunciations>;
  /** Gives nothing for words that suit no script well enough; they stay as they are. */
  spell: (language: Language, ipa: string) => Spelling | null;
  scope: Scope;
  /** The style sheet of respelled words, for shadow roots. */
  styles: string;
}

interface Sentence {
  language: Language;
  text: string;
  words: Word[];
  offset: number;
}

/** A replacement in a block, before it is clear in which node. */
type Found = Replacement & { language: Language };

interface Job {
  block: Block;
  sentences: Sentence[];
}

/**
 * How far ahead of the reader text is respelled, in heights of the view. Each respelled word is some
 * elements more for the browser to lay out, so on a long page the rest waits until it comes closer.
 */
const AHEAD = 1;
/** Characters handled in one go, so that the page stays responsive in between. */
const BATCH_SIZE = 8000;
/**
 * How long, in milliseconds, a node has to stay unchanged. Pages that build up a
 * text piece by piece would otherwise write to a text node that is already emptied.
 */
const QUIET = 250;
/** The same for text that grew at its end, as it does while an answer is streamed. */
const GROWING_QUIET = 3000;
/** How many texts are remembered to show them again at once. */
const REMEMBERED = 2000;
/** How long, in milliseconds, an order of blocks is kept at least while the reader scrolls. */
const REORDER_AFTER = 200;
const RETRY_AFTER = 1000;
const LONGEST_RETRY = 10_000;

/** When, in milliseconds after one was found, to see whether elements have got a shadow root. */
const HOST_CHECKS = [250, 500, 1000, 2000, 4000, 8000];
const MOST_HOSTS = 5000;

const WATCHED: MutationObserverInit = {
  childList: true,
  characterData: true,
  subtree: true,
  characterDataOldValue: true,
  attributeFilter: ['contenteditable', 'translate', 'class', 'lang', 'role'],
  attributeOldValue: true,
};

/**
 * The language each page declared at first, by its root element, as a document can be written anew.
 * Kept beyond a respeller, as new settings start another one.
 */
const declaredAtFirst = new WeakMap<Element, string>();
/** Without the region: "en" for "en-GB". */
const rootLanguage = (doc: Document): string => (doc.documentElement?.lang ?? '').toLowerCase().split('-')[0]!;
/** Remembers the language of a page, unless that was done before. To be called early, as a browser may translate on its own. */
export function noteLanguage(doc: Document): void {
  const root = doc.documentElement;
  if (root && !declaredAtFirst.has(root)) declaredAtFirst.set(root, rootLanguage(doc));
}

const segmenter = new Intl.Segmenter('en', { granularity: 'sentence' });
const nextTask = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

/** Keeps a page respelled, including text that appears later. */
export class Respeller {
  #options: RespellerOptions;
  readonly #renderer: Renderer;
  readonly #observer: MutationObserver;
  readonly #doc: Document;
  /** Any letter that a word of the wanted languages can have. Text without one is not worth judging. */
  readonly #letters: RegExp;
  readonly #abort = new AbortController();
  /** Elements that may still get a shadow root. */
  readonly #possibleHosts = new Set<Element>();
  #hostChecks = 0;
  #hostTimer: ReturnType<typeof setTimeout> | undefined;
  readonly #known = new Map<Language, Map<string, string[] | null>>();
  /** Tells when text that waits far from the view comes closer. */
  readonly #nearby: IntersectionObserver;
  /** That text, by the element that is observed for it. */
  readonly #far = new WeakMap<Element, Set<Text>>();
  /** Text that has just come closer. */
  readonly #arrived = new Set<Text>();
  /** Changed nodes and the time from which they can be handled. */
  readonly #queue = new Map<Node, number>();
  /** One time for all changes that come together. Otherwise a part may be due alone, and too short to be worth measuring how far away it is. */
  #changedAt: number | undefined;
  /** Texts of blocks that were shown respelled. */
  readonly #shown = new Set<string>();
  /** Whether respelled text left the page in the changes handled last. */
  #removed = false;
  /** Texts that were shown again at once, and the time from which that may happen again. */
  readonly #againFrom = new Map<string, number>();
  #timer: ReturnType<typeof setTimeout> | undefined;
  #running = false;
  /** Whether anything was scrolled since the waiting blocks were put in order, and when that was. */
  #scrolled = false;
  #orderedAt = 0;
  readonly #onScroll = (): void => { this.#scrolled = true; };
  #started = false;
  #stopped = false;
  /** Whether the whole page is to be gone through again, whatever is left of this time. */
  #restart = false;
  #failures = 0;
  /** No lookups before this time, because the last one failed. */
  #pausedUntil = 0;

  /** Watches the document as a whole, as some pages replace the body or even the root element. */
  constructor(doc: Document, options: RespellerOptions) {
    this.#doc = doc;
    this.#options = options;
    this.#letters = new RegExp(`[${options.languages.map((language) => RULES[language].letters).join('')}]`, 'u');
    noteLanguage(doc);
    this.#renderer = new Renderer(doc, options.styles, (change) => this.#quietly(change));
    this.#observer = new MutationObserver((records) => {
      this.#onMutations(records);
      this.#showAgain(records);
    });
    const margin = `${AHEAD * 100}% 0px`;
    // With the document as root, the margin also counts in frames from other sites.
    const area: IntersectionObserverInit & { scrollMargin: string } = { root: doc, rootMargin: margin, scrollMargin: margin };
    this.#nearby = new IntersectionObserver((entries) => this.#onNearby(entries), area);
    this.#watchScrolling(doc);
    // No event tells when a page makes itself editable as a whole, but these come before the first change.
    for (const type of ['focusin', 'pointerdown', 'beforeinput']) {
      doc.addEventListener(type, () => {
        if (this.#editable()) this.#quietly(() => this.#renderer.keepSelection(() => this.#renderer.restoreAcross(doc.documentElement)));
      }, { capture: true, signal: this.#abort.signal });
    }
  }

  /**
   * `waiting` is what `stop()` of the respeller before this one returned. Without
   * it, text may be growing already, which only shows after a moment.
   */
  async start(waiting?: ReadonlyMap<Node, number>): Promise<void> {
    this.#renderer.unwrapCopies(this.#doc.documentElement);
    this.#observer.observe(this.#doc, WATCHED);
    if (waiting) for (const [node, time] of waiting) this.#queue.set(node, time);
    else await new Promise((resolve) => setTimeout(resolve, QUIET));
    this.#started = true;
    this.#queue.set(this.#doc.documentElement, 0);
    return this.#run();
  }

  /** Takes over another way to spell. Text that stays the same is left alone, and none turns back in between. */
  async setSpell(spell: RespellerOptions['spell']): Promise<void> {
    this.#options = { ...this.#options, spell };
    // The first run is still to come, and waits to see which text is growing.
    if (!this.#started) return;
    this.#restart = true;
    this.#queue.set(this.#doc.documentElement, 0);
    return this.#run();
  }

  /** Respells what is selected but still waits far from the view, so that a copy is not half in one spelling and half in the other. */
  async respellSelected(): Promise<void> {
    const around = this.#renderer.aroundSelection();
    if (!around || this.#editable()) return;
    const blocks = this.#collect([around]).filter(({ pieces }) => pieces.some(({ node }) => this.#renderer.isSelected(node)));
    // Shown at once: with all of a long page selected, the browser takes long to draw it after each change.
    const found: Job[] = [];
    for (const batch of batches(blocks)) {
      const jobs = batch.map((block) => this.#read(block));
      if (await this.#lookUp(jobs)) found.push(...jobs);
      if (this.#stopped) return;
    }
    this.#show(found);
  }

  /** The selected text as it is shown, with the respelled words. */
  selectedText(): string {
    return this.#renderer.selectedText();
  }

  /** Returns the changed nodes that were still waiting. */
  stop(): ReadonlyMap<Node, number> {
    this.#stopped = true;
    this.#abort.abort();
    clearTimeout(this.#timer);
    clearTimeout(this.#hostTimer);
    this.#onMutations(this.#observer.takeRecords());
    this.#observer.disconnect();
    this.#nearby.disconnect();
    this.#renderer.destroy();
    return this.#queue;
  }

  /** Pages can be edited as a whole, which editors in frames make use of. */
  #editable(): boolean {
    return this.#doc.designMode === 'on';
  }

  /**
   * The only language to respell, if any. A browser that translates a page declares the new language first.
   * It would take each respelled word for a text of its own, or lose the text around it. So all text is
   * given back then, and what is still in another language is left to the translator.
   */
  #onlyLanguage(): string | null {
    noteLanguage(this.#doc);
    const now = rootLanguage(this.#doc);
    // A translator always declares one.
    return now === '' || now === declaredAtFirst.get(this.#doc.documentElement) ? null : now;
  }

  #collect(nodes: Iterable<Node>): Block[] {
    return collectBlocks(nodes, (node) => this.#renderer.textOf(node), this.#options.scope, {
      shadow: (root) => {
        if (!this.#renderer.enter(root)) return;
        this.#observer.observe(root, WATCHED);
        this.#watchScrolling(root);
      },
      possibleHost: (element) => {
        if (this.#possibleHosts.size >= MOST_HOSTS || this.#possibleHosts.has(element)) return;
        this.#possibleHosts.add(element);
        this.#hostChecks = 0;
        this.#checkHostsLater();
      },
    }).filter(({ text }) => this.#letters.test(text));
  }

  /** Components often get their shadow root only once their script has loaded, and nothing reports it. */
  #checkHostsLater(): void {
    if (this.#hostTimer !== undefined || this.#stopped || this.#hostChecks >= HOST_CHECKS.length) return;
    this.#hostTimer = setTimeout(() => {
      this.#hostTimer = undefined;
      this.#checkHosts();
      this.#checkHostsLater();
    }, HOST_CHECKS[this.#hostChecks++]);
  }

  #checkHosts(): void {
    for (const host of this.#possibleHosts) {
      if (host.isConnected && !host.shadowRoot) continue;
      this.#possibleHosts.delete(host);
      if (host.isConnected) this.#enqueue(host.shadowRoot!);
    }
    this.#schedule();
  }

  /** Handles what the page did so far, then hides our own changes from the observer. */
  #quietly(change: () => void): void {
    this.#onMutations(this.#observer.takeRecords());
    change();
    this.#observer.takeRecords();
  }

  /**
   * Pages often replace a whole area to change a detail in it. Text that was just
   * shown is respelled before the browser paints, so that it does not flicker.
   * Without a removal it could be the beginning of a longer text, which has to wait,
   * and so could a text node that comes without an element of its own.
   *
   * This runs before the page gets a turn. If the page answers by replacing the
   * text once more, the two would go on forever, so the same text then has to wait.
   */
  #showAgain(records: readonly MutationRecord[]): void {
    if (!this.#removed || this.#stopped || this.#editable()) return;
    const added = new Set(records.flatMap((r) => [...r.addedNodes]).filter((node) => node instanceof Element && node.isConnected));
    let size = 0;
    for (const node of added) size += node.textContent?.length ?? 0;
    if (added.size === 0 || size > BATCH_SIZE) return;
    const now = performance.now();
    for (const [text, time] of this.#againFrom) if (time <= now) this.#againFrom.delete(text);
    const blocks = this.#collect(added).filter(
      ({ text, pieces }) => this.#shown.has(text) && !this.#againFrom.has(text) && pieces.every(({ node }) => !this.#queue.has(node)),
    );
    if (blocks.length === 0) return;
    for (const { text } of blocks) this.#againFrom.set(text, now + QUIET);
    this.#show(blocks.map((block) => this.#read(block)), true);
  }

  #onMutations(records: MutationRecord[]): void {
    this.#removed = false;
    this.#changedAt = performance.now();
    // Text first: a node the page wrote to must not get its old text back when it was also moved.
    for (const record of records) if (record.type === 'characterData') this.#onText(record);
    for (const node of this.#renderer.undoNormalize(records.flatMap((r) => [...r.removedNodes]))) this.#enqueue(node);
    for (const record of records) {
      if (record.type === 'attributes') this.#onAttribute(record);
      else if (record.type === 'childList') this.#onChildren(record);
    }
    if (records.length > 0 && this.#renderer.leaveDetached()) this.#removed = true;
    this.#observer.takeRecords();
    this.#changedAt = undefined;
    this.#schedule();
  }

  #onText({ target, oldValue }: MutationRecord): void {
    const node = target as Text;
    this.#renderer.forget(node);
    const grew = oldValue !== null && oldValue !== '' && node.data.length > oldValue.length && node.data.startsWith(oldValue);
    this.#enqueue(node, grew ? GROWING_QUIET : QUIET);
  }

  #onAttribute({ target, attributeName, oldValue }: MutationRecord): void {
    const element = target as Element;
    if (attributeName === 'class') {
      const before = /(?:^|\s)notranslate(?:\s|$)/.test(oldValue ?? '');
      if (before === element.classList.contains('notranslate')) return;
    }
    if (attributeName === 'lang' && element === this.#doc.documentElement && (oldValue ?? '').toLowerCase().split('-')[0] !== rootLanguage(this.#doc)) {
      this.#renderer.restoreAcross(element);
    }
    if (isSkipped(element, this.#options.scope)) this.#renderer.restoreAcross(element);
    else this.#enqueue(element);
  }

  #onChildren({ addedNodes, removedNodes }: MutationRecord): void {
    const renderer = this.#renderer;
    for (const node of removedNodes) {
      const owner = renderer.ownerOf(node);
      if (owner && renderer.isAnchor(owner)) {
        // The page removed the visible text itself, for example as the last child.
        if (!node.isConnected && owner.isConnected) renderer.forget(owner);
      } else if (renderer.isAnchor(node)) {
        renderer.restore(node);
        this.#removed ||= !node.isConnected;
      } else if (node instanceof Element && !node.isConnected) {
        if (renderer.restoreWithin(node)) this.#removed = true;
      }
    }
    for (const node of addedNodes) {
      if (!node.isConnected || node.nodeName === 'CYREN-TIP') continue;
      const before = node.previousSibling;
      if (before && renderer.isAnchor(before)) renderer.reattach(before);
      if (node instanceof Element) {
        renderer.unwrapCopies(node);
        if (isSkipped(node, this.#options.scope)) renderer.restoreAcross(node);
      }
      this.#enqueue(node);
    }
  }

  #enqueue(node: Node, delay = QUIET): void {
    this.#queue.set(node, Math.max(this.#queue.get(node) ?? 0, (this.#changedAt ?? performance.now()) + delay));
  }

  #schedule(): void {
    if (this.#queue.size === 0 || this.#running || this.#stopped || this.#timer !== undefined) return;
    this.#timer = setTimeout(() => {
      this.#timer = undefined;
      void this.#run();
    }, QUIET);
  }

  async #run(): Promise<void> {
    if (this.#running) return;
    this.#running = true;
    try {
      for (let nodes = this.#takeDue(); nodes.length > 0; nodes = this.#takeDue()) {
        this.#restart = false;
        this.#checkHosts();
        const blocks = this.#editable() ? [] : this.#collect(nodes);
        let waiting = this.#inOrder(blocks);
        while (waiting.length > 0 && !this.#restart) {
          if (this.#stopped) return;
          if (this.#scrolled && performance.now() > this.#orderedAt + REORDER_AFTER) waiting = this.#inOrder(waiting.flat());
          // All of it may be far away by now.
          if (waiting.length === 0) break;
          if (!(await this.#respell(waiting[0]!))) {
            this.#postpone(waiting.flat());
            return;
          }
          waiting.shift();
          await nextTask();
        }
      }
    } finally {
      this.#running = false;
      this.#schedule();
    }
  }

  /** Captured, as pages can also scroll in an area of their own. These events do not leave a shadow root. */
  #watchScrolling(tree: Tree): void {
    tree.addEventListener('scroll', this.#onScroll, { capture: true, passive: true, signal: this.#abort.signal });
  }

  /** Batches of what is near the view, nearest first. The rest is left to be observed. */
  #inOrder(blocks: readonly Block[]): Block[][] {
    const moved = this.#scrolled;
    this.#scrolled = false;
    this.#orderedAt = performance.now();
    // Not worth measuring.
    if (blocks.reduce((sum, { text }) => sum + text.length, 0) <= BATCH_SIZE) {
      this.#arrived.clear();
      return [...batches(blocks)];
    }
    const distances = new Map<Holder, number>();
    const distance = (holder: Holder): number => {
      let result = distances.get(holder);
      if (result === undefined) distances.set(holder, (result = distanceOf(holder)));
      return result;
    };
    const near = blocks.filter((block) => {
      const box = boxOf(block.element);
      if (!box || distance(box) <= AHEAD * innerHeight) return true;
      // The observer can see what has no size to measure. After scrolling, its word may be outdated.
      if (!moved && block.pieces.some(({ node }) => this.#arrived.has(node))) return true;
      this.#leaveFar(box, block);
      return false;
    });
    this.#arrived.clear();
    // Infinity minus itself is not a number.
    return [...batches(near.toSorted((a, b) => {
      const [x, y] = [distance(a.element), distance(b.element)];
      return x === y ? 0 : x - y;
    }))];
  }

  #leaveFar(box: Element, { pieces }: Block): void {
    let nodes = this.#far.get(box);
    if (!nodes) this.#far.set(box, (nodes = new Set()));
    for (const { node } of pieces) nodes.add(node);
    // Anew each time, as it only reports changes, and the box may be near already.
    this.#nearby.unobserve(box);
    this.#nearby.observe(box);
  }

  #onNearby(entries: readonly IntersectionObserverEntry[]): void {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      this.#nearby.unobserve(target);
      for (const node of this.#far.get(target) ?? []) {
        // What changed a moment ago comes up by itself.
        if (!node.isConnected || this.#queue.has(node)) continue;
        this.#queue.set(node, 0);
        this.#arrived.add(node);
      }
      this.#far.delete(target);
    }
    if (this.#queue.size > 0) void this.#run();
  }

  #takeDue(): Node[] {
    const now = performance.now();
    if (this.#stopped || now < this.#pausedUntil) return [];
    const due = [...this.#queue].filter(([, time]) => time <= now).map(([node]) => node);
    for (const node of due) this.#queue.delete(node);
    return due;
  }

  /** Returns false if the dictionary could not be reached. */
  async #respell(blocks: Block[]): Promise<boolean> {
    // Links to other languages stand next to the text on many pages. It should not wait until the dictionaries of all are there.
    const groups = new Map<string, Job[]>();
    for (const block of blocks) {
      const job = this.#read(block);
      const languages = [...new Set(job.sentences.map(({ language }) => language))].sort().join();
      const group = groups.get(languages);
      if (group) group.push(job);
      else groups.set(languages, [job]);
    }
    const reached = await Promise.all([...groups.values()].map(async (jobs) => {
      if (!(await this.#lookUp(jobs))) return false;
      if (!this.#stopped) this.#show(jobs);
      return true;
    }));
    return !reached.includes(false);
  }

  /** `atOnce` also renders nodes that still wait. */
  #show(jobs: readonly Job[], atOnce = false): void {
    this.#quietly(() => this.#renderer.keepSelection(() => jobs.forEach((job) => this.#apply(job, atOnce))));
  }

  /** Counts one failure for all blocks that were waiting, however many batches they fill. */
  #postpone(blocks: readonly Block[]): void {
    if (this.#stopped) return;
    this.#failures++;
    this.#pausedUntil = performance.now() + Math.min(RETRY_AFTER * this.#failures, LONGEST_RETRY);
    for (const block of blocks) this.#requeue(block);
  }

  async #lookUp(jobs: readonly Job[]): Promise<boolean> {
    const sentences = jobs.flatMap((job) => job.sentences);
    try {
      const asked = await Promise.all(this.#options.languages.map(async (language) => {
        const known = this.#known.get(language) ?? new Map<string, string[] | null>();
        this.#known.set(language, known);
        const words = new Set(sentences.flatMap((s) => (s.language === language ? s.words.map((w) => w.key) : [])));
        const missing = [...words].filter((word) => !known.has(word));
        if (missing.length === 0) return false;
        const found = await this.#options.lookup(language, missing);
        for (const word of missing) known.set(word, Object.hasOwn(found, word) ? found[word]! : null);
        return true;
      }));
      if (asked.includes(true)) this.#failures = 0;
      return true;
    } catch (error) {
      if (!this.#stopped) console.warn('Cyrillic English: dictionary lookup failed', error);
      return false;
    }
  }

  #read(block: Block): Job {
    const parts = [...segmenter.segment(block.text)];
    const judged = judgeBlock(parts.map((p) => p.segment), this.#options.languages, declaredLanguage(block.element));
    const sentences = parts.flatMap(({ segment, index }, i) => {
      const language = judged[i];
      return language ? [{ language, text: segment, words: findWords(segment, RULES[language].letters), offset: index }] : [];
    });
    return { block, sentences };
  }

  setTints(tints: Tints): void {
    this.#renderer.setTints(tints);
  }

  #requeue({ pieces }: Block): void {
    const node = pieces.find((p) => p.node.isConnected)?.node;
    if (node) this.#enqueue(node);
  }

  #apply({ block, sentences }: Job, atOnce: boolean): void {
    if (this.#editable()) return;
    const current = block.pieces.every(
      ({ node, text }) => node.isConnected && this.#renderer.textOf(node) === text && !isSkipped(node, this.#options.scope),
    );
    if (!current) return this.#requeue(block);

    const only = this.#onlyLanguage();
    const all = sentences.filter(({ language }) => only === null || language === only).flatMap((sentence) => this.#replace(sentence, block.text));
    if (all.length > 0) this.#remember(block.text);
    let next = 0;
    for (const { node, text, start, kept, lang } of block.pieces) {
      const end = start + text.length;
      const own: Replacement[] = [];
      while (next < all.length && all[next]!.start < end) {
        const { language, ...r } = all[next]!;
        // A word that is split over two nodes ("<b>w</b>ord") fits in neither and stays as is.
        if (r.start >= start && r.end <= end && !kept && (lang === null || lang === language)) own.push({ ...r, start: r.start - start, end: r.end - start });
        next++;
      }
      // A node that still waits may be growing, even if its neighbours are due.
      if (atOnce || !this.#waits(node)) this.#renderer.render(node, own, only !== null);
    }
  }

  /** Whether a node or something around it was changed a moment ago. */
  #waits(node: Node): boolean {
    for (let n: Node | null = node; n; n = parentOf(n)) if (this.#queue.has(n)) return true;
    return false;
  }

  #remember(text: string): void {
    this.#shown.delete(text);
    this.#shown.add(text);
    if (this.#shown.size > REMEMBERED) this.#shown.delete(this.#shown.values().next().value!);
  }

  #replace({ language, text: sentence, words, offset }: Sentence, whole: string): Found[] {
    const { isShortened, pickPronunciation } = RULES[language];
    const known = this.#known.get(language);
    return words.flatMap((word, at): Found[] => {
      const variants = known?.get(word.key);
      if (!variants || isAcronym(word.text, sentence, words)) return [];
      // Beyond the sentence, as a period can look like its end.
      const [from, to] = [offset + word.start, offset + word.end];
      if (isShortened(word, whole.slice(Math.max(0, from - 4), from), whole.slice(to, to + 4))) return [];
      const picked = pickPronunciation(word.key, variants, { sentence, words, at });
      // Where it stays open which word is meant, it does not matter as long as all are spelled the same.
      const spellings = (picked ? [picked] : variants.map((ipa) => ipa.replace(CAPITAL, ''))).map((ipa) => this.#options.spell(language, ipa));
      const [result] = spellings;
      if (!result || spellings.some((other) => other?.text !== result.text || other.script !== result.script)) return [];
      const ipa = picked ?? allReadings(variants);
      const { start, end, text } = word;
      return [{ start: offset + start, end: offset + end, text: matchCase(text, result.text, result.lang), ipa, script: result.script, language }];
    });
  }
}

/** How far, in pixels, something is above or below the view; infinitely far if it is not shown. */
function distanceOf(holder: Holder): number {
  let box: Element | null = isShadowRoot(holder) ? holder.host : holder;
  let measured: Element | Range = box;
  // Measuring what the browser skips ("content-visibility: auto") would make it lay out each such area by itself.
  while (box && !box.checkVisibility({ contentVisibilityAuto: true })) {
    if (getComputedStyle(box).display !== 'contents') return Infinity;
    // It has no box of its own, but what is in it has.
    if (measured instanceof Element) {
      measured = document.createRange();
      measured.selectNodeContents(holder);
    }
    const parent: Node | null = box.assignedSlot ?? parentOf(box);
    box = isShadowRoot(parent) ? parent.host : (parent as Element | null);
  }
  const { top, bottom, width, height } = measured.getBoundingClientRect();
  return width === 0 && height === 0 ? Infinity : Math.max(0, top - innerHeight, -bottom);
}

/** The element whose box holds the text, as one with "display: contents" has none and is never observed to be in view. */
function boxOf(holder: Holder): Element | null {
  let at: Node | null = holder;
  while (at) {
    if (at instanceof Element) {
      if (getComputedStyle(at).display !== 'contents') return at;
      at = at.assignedSlot ?? parentOf(at);
    } else at = isShadowRoot(at) ? at.host : null;
  }
  return null;
}

function* batches(blocks: readonly Block[]): Generator<Block[]> {
  let batch: Block[] = [];
  let size = 0;
  for (const block of blocks) {
    batch.push(block);
    size += block.text.length;
    if (size < BATCH_SIZE) continue;
    yield batch;
    batch = [];
    size = 0;
  }
  if (batch.length > 0) yield batch;
}
