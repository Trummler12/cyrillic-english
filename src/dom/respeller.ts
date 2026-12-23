import type { Transliterator } from '../engine/transliterate.ts';
import { matchCase } from '../engine/transliterate.ts';
import { judgeBlock } from '../lang/detect.ts';
import { pickPronunciation } from '../lang/homographs.ts';
import { findWords, isAcronym, type Word } from '../lang/words.ts';
import type { Pronunciations } from '../shared/messages.ts';
import { type Block, collectBlocks, declaresEnglish, isSkipped } from './blocks.ts';
import { Renderer, type Replacement } from './renderer.ts';

export interface RespellerOptions {
  /** Rejects when the dictionary cannot be reached, as opposed to a word it lacks. */
  lookup: (words: string[]) => Promise<Pronunciations>;
  transliterate: Transliterator;
  /** From 0 to 1; words that match worse stay as they are. */
  minMatch: number;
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
const RETRIES = 3;
const RETRY_AFTER = 1000;

const segmenter = new Intl.Segmenter('en', { granularity: 'sentence' });
const nextTask = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

/** Keeps a page respelled, including text that appears later. */
export class Respeller {
  readonly #options: RespellerOptions;
  readonly #renderer: Renderer;
  readonly #observer: MutationObserver;
  readonly #root: Element;
  readonly #known = new Map<string, string[] | null>();
  /** Changed nodes and the time from which they can be handled. */
  readonly #queue = new Map<Node, number>();
  #timer: ReturnType<typeof setTimeout> | undefined;
  #running = false;
  #stopped = false;
  #failures = 0;

  /** Watches the root element rather than the body, which some pages replace when they navigate. */
  constructor(doc: Document, options: RespellerOptions) {
    this.#root = doc.documentElement;
    this.#options = options;
    this.#renderer = new Renderer(doc, (change) => this.#quietly(change));
    this.#observer = new MutationObserver((records) => this.#onMutations(records));
  }

  start(): Promise<void> {
    this.#renderer.unwrapCopies(this.#root);
    this.#observer.observe(this.#root, {
      childList: true,
      characterData: true,
      subtree: true,
      attributeFilter: ['contenteditable', 'translate', 'class'],
      attributeOldValue: true,
    });
    this.#queue.set(this.#root, 0);
    return this.#run();
  }

  stop(): void {
    this.#stopped = true;
    clearTimeout(this.#timer);
    this.#observer.disconnect();
    this.#renderer.destroy();
  }

  /** Handles what the page did so far, then hides our own changes from the observer. */
  #quietly(change: () => void): void {
    this.#onMutations(this.#observer.takeRecords());
    change();
    this.#observer.takeRecords();
  }

  #onMutations(records: MutationRecord[]): void {
    for (const record of records) {
      if (record.type === 'characterData') this.#onText(record.target as Text);
      else if (record.type === 'attributes') this.#onAttribute(record);
      else this.#onChildren(record);
    }
    this.#observer.takeRecords();
    this.#schedule();
  }

  #onText(node: Text): void {
    this.#renderer.forget(node);
    this.#enqueue(node);
  }

  #onAttribute({ target, attributeName, oldValue }: MutationRecord): void {
    const element = target as Element;
    if (attributeName === 'class') {
      const before = /(?:^|\s)notranslate(?:\s|$)/.test(oldValue ?? '');
      if (before === element.classList.contains('notranslate')) return;
    }
    if (isSkipped(element)) this.#renderer.restoreWithin(element);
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
      } else if (node instanceof Element && !node.isConnected) {
        renderer.restoreWithin(node);
      }
    }
    for (const node of addedNodes) {
      if (!node.isConnected || node.nodeName === 'CYREN-TIP') continue;
      const before = node.previousSibling;
      if (before && renderer.isAnchor(before)) renderer.reattach(before);
      if (node instanceof Element) renderer.unwrapCopies(node);
      this.#enqueue(node);
    }
  }

  #enqueue(node: Node, delay = QUIET): void {
    this.#queue.set(node, performance.now() + delay);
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
        const blocks = collectBlocks(nodes, (node) => this.#renderer.textOf(node));
        for (const batch of batches(blocks)) {
          if (this.#stopped) return;
          await this.#respell(batch);
          await nextTask();
        }
      }
    } finally {
      this.#running = false;
      this.#schedule();
    }
  }

  #takeDue(): Node[] {
    if (this.#stopped) return [];
    const now = performance.now();
    const due = [...this.#queue].filter(([, time]) => time <= now).map(([node]) => node);
    for (const node of due) this.#queue.delete(node);
    return due;
  }

  async #respell(blocks: Block[]): Promise<void> {
    const jobs = blocks.map(readBlock);
    if (!(await this.#lookUp(jobs))) {
      for (const block of blocks) this.#requeue(block, RETRY_AFTER * this.#failures);
      return;
    }
    if (this.#stopped) return;
    this.#quietly(() => this.#renderer.keepSelection(() => jobs.forEach((job) => this.#apply(job))));
  }

  /** Returns false if the blocks should be tried again later. */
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
      if (this.#stopped) return true;
      console.warn('Cyrillic English: dictionary lookup failed', error);
      return ++this.#failures > RETRIES;
    }
  }

  #requeue({ pieces }: Block, delay?: number): void {
    const node = pieces.find((p) => p.node.isConnected)?.node;
    if (node) this.#enqueue(node, delay);
  }

  #apply({ block, sentences }: Job): void {
    const current = block.pieces.every(
      ({ node, text }) => node.isConnected && this.#renderer.textOf(node) === text && !isSkipped(node.parentElement!),
    );
    if (!current) return this.#requeue(block);

    const all = sentences.flatMap((sentence) => this.#replace(sentence));
    let next = 0;
    for (const { node, text, start, foreign } of block.pieces) {
      const end = start + text.length;
      const own: Replacement[] = [];
      while (next < all.length && all[next]!.start < end) {
        const r = all[next]!;
        // A word that is split over two nodes ("<b>w</b>ord") fits in neither and stays as is.
        if (r.start >= start && r.end <= end && !foreign) own.push({ ...r, start: r.start - start, end: r.end - start });
        next++;
      }
      this.#renderer.render(node, own);
    }
  }

  #replace({ text: sentence, words, offset }: Sentence): Replacement[] {
    const keys = words.map((w) => w.key);
    return words.flatMap((word, at): Replacement[] => {
      const variants = this.#known.get(word.key);
      if (!variants || isAcronym(word.text, sentence)) return [];
      const ipa = pickPronunciation(word.key, variants, { words: keys, at });
      const result = ipa && this.#options.transliterate(ipa);
      if (!result || result.match < this.#options.minMatch) return [];
      return [{ start: offset + word.start, end: offset + word.end, text: matchCase(word.text, result.text), ipa }];
    });
  }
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
