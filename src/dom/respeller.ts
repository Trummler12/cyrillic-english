import { matchCase, type Spelling } from '../engine/transliterate.ts';
import { judgeBlock } from '../lang/detect.ts';
import { pickPronunciation } from '../lang/homographs.ts';
import { findWords, isAcronym, isShortened, type Word } from '../lang/words.ts';
import type { Pronunciations } from '../shared/messages.ts';
import { type Block, collectBlocks, declaresEnglish } from './blocks.ts';
import { isSkipped, type Scope } from './parts.ts';
import { type Holder, isShadowRoot, parentOf, type Tree } from './trees.ts';
import { Renderer, type Replacement, type Tints } from './renderer.ts';

export interface RespellerOptions {
  /** Rejects when the dictionary cannot be reached, as opposed to a word it lacks. */
  lookup: (words: string[]) => Promise<Pronunciations>;
  /** Gives nothing for words that suit no script well enough; they stay as they are. */
  spell: (ipa: string) => Spelling | null;
  scope: Scope;
  /** The style sheet of respelled words, for shadow roots. */
  styles: string;
}

interface Sentence {
  text: string;
  words: Word[];
  offset: number;
}

interface Job {
  block: Block;
  sentences: Sentence[];
}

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

const segmenter = new Intl.Segmenter('en', { granularity: 'sentence' });
const nextTask = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

/** Keeps a page respelled, including text that appears later. */
export class Respeller {
  #options: RespellerOptions;
  readonly #renderer: Renderer;
  readonly #observer: MutationObserver;
  readonly #doc: Document;
  readonly #abort = new AbortController();
  /** Elements that may still get a shadow root. */
  readonly #possibleHosts = new Set<Element>();
  #hostChecks = 0;
  #hostTimer: ReturnType<typeof setTimeout> | undefined;
  readonly #known = new Map<string, string[] | null>();
  /** Changed nodes and the time from which they can be handled. */
  readonly #queue = new Map<Node, number>();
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
    this.#renderer = new Renderer(doc, options.styles, (change) => this.#quietly(change));
    this.#observer = new MutationObserver((records) => {
      this.#onMutations(records);
      this.#showAgain(records);
    });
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

  /** Returns the changed nodes that were still waiting. */
  stop(): ReadonlyMap<Node, number> {
    this.#stopped = true;
    this.#abort.abort();
    clearTimeout(this.#timer);
    clearTimeout(this.#hostTimer);
    this.#onMutations(this.#observer.takeRecords());
    this.#observer.disconnect();
    this.#renderer.destroy();
    return this.#queue;
  }

  /** Pages can be edited as a whole, which editors in frames make use of. */
  #editable(): boolean {
    return this.#doc.designMode === 'on';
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
    });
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
    this.#show(blocks.map(readBlock), true);
  }

  #onMutations(records: MutationRecord[]): void {
    this.#removed = false;
    // Text first: a node the page wrote to must not get its old text back when it was also moved.
    for (const record of records) if (record.type === 'characterData') this.#onText(record);
    for (const node of this.#renderer.undoNormalize(records.flatMap((r) => [...r.removedNodes]))) this.#enqueue(node);
    for (const record of records) {
      if (record.type === 'attributes') this.#onAttribute(record);
      else if (record.type === 'childList') this.#onChildren(record);
    }
    if (records.length > 0 && this.#renderer.leaveDetached()) this.#removed = true;
    this.#observer.takeRecords();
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
    this.#queue.set(node, Math.max(this.#queue.get(node) ?? 0, performance.now() + delay));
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

  #inOrder(blocks: readonly Block[]): Block[][] {
    this.#scrolled = false;
    this.#orderedAt = performance.now();
    return [...batches(nearestFirst(blocks))];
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
    const jobs = blocks.map(readBlock);
    if (!(await this.#lookUp(jobs))) return false;
    if (this.#stopped) return true;
    this.#show(jobs);
    return true;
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
    const words = new Set(jobs.flatMap((job) => job.sentences.flatMap((s) => s.words.map((w) => w.key))));
    const missing = [...words].filter((word) => !this.#known.has(word));
    if (missing.length === 0) return true;
    try {
      const found = await this.#options.lookup(missing);
      for (const word of missing) this.#known.set(word, Object.hasOwn(found, word) ? found[word]! : null);
      this.#failures = 0;
      return true;
    } catch (error) {
      if (!this.#stopped) console.warn('Cyrillic English: dictionary lookup failed', error);
      return false;
    }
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

    const all = sentences.flatMap((sentence) => this.#replace(sentence, block.text));
    if (all.length > 0) this.#remember(block.text);
    let next = 0;
    for (const { node, text, start, kept } of block.pieces) {
      const end = start + text.length;
      const own: Replacement[] = [];
      while (next < all.length && all[next]!.start < end) {
        const r = all[next]!;
        // A word that is split over two nodes ("<b>w</b>ord") fits in neither and stays as is.
        if (r.start >= start && r.end <= end && !kept) own.push({ ...r, start: r.start - start, end: r.end - start });
        next++;
      }
      // A node that still waits may be growing, even if its neighbours are due.
      if (atOnce || !this.#waits(node)) this.#renderer.render(node, own);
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

  #replace({ text: sentence, words, offset }: Sentence, whole: string): Replacement[] {
    return words.flatMap((word, at): Replacement[] => {
      const variants = this.#known.get(word.key);
      if (!variants || isAcronym(word.text, sentence)) return [];
      // Beyond the sentence, as a period can look like its end.
      const [from, to] = [offset + word.start, offset + word.end];
      if (isShortened(word, whole.slice(Math.max(0, from - 4), from), whole.slice(to, to + 4))) return [];
      const ipa = pickPronunciation(word.key, variants, { sentence, words, at });
      const result = ipa && this.#options.spell(ipa);
      if (!result) return [];
      const { start, end, text } = word;
      return [{ start: offset + start, end: offset + end, text: matchCase(text, result.text), ipa, script: result.script }];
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

/** Blocks in view come first, then the others by their distance from it, and hidden ones last. */
function nearestFirst(blocks: readonly Block[]): readonly Block[] {
  if (blocks.reduce((sum, { text }) => sum + text.length, 0) <= BATCH_SIZE) return blocks;
  const distances = new Map<Holder, number>();
  for (const { element } of blocks) {
    if (distances.has(element)) continue;
    distances.set(element, distanceOf(element));
  }
  // Infinity minus itself is not a number.
  return blocks.toSorted((a, b) => {
    const [x, y] = [distances.get(a.element)!, distances.get(b.element)!];
    return x === y ? 0 : x - y;
  });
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

function readBlock(block: Block): Job {
  const parts = [...segmenter.segment(block.text)];
  const english = judgeBlock(parts.map((p) => p.segment), declaresEnglish(block.element));
  const sentences = parts
    .filter((_, i) => english[i])
    .map((p) => ({ text: p.segment, words: findWords(p.segment), offset: p.index }));
  return { block, sentences };
}
