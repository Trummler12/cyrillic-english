import type { Transliterator } from '../engine/transliterate.ts';
import { matchCase } from '../engine/transliterate.ts';
import { judgeBlock } from '../lang/detect.ts';
import { pickPronunciation } from '../lang/homographs.ts';
import { findWords, isAcronym, type Word } from '../lang/words.ts';
import type { Pronunciations } from '../shared/messages.ts';
import { type Block, collectBlocks, declaresEnglish } from './blocks.ts';
import { Renderer, type Replacement } from './renderer.ts';

export interface RespellerOptions {
  lookup: (words: string[]) => Promise<Pronunciations>;
  transliterate: Transliterator;
  /** From 0 to 1; words that match worse stay as they are. */
  minMatch: number;
}

interface Job {
  nodes: Text[];
  text: string;
  sentences: { text: string; words: Word[]; offset: number }[];
}

const BLOCKS_PER_BATCH = 150;
const segmenter = new Intl.Segmenter('en', { granularity: 'sentence' });
const nextTask = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

/** Keeps a page respelled, including text that appears later. */
export class Respeller {
  readonly #options: RespellerOptions;
  readonly #renderer: Renderer;
  readonly #observer: MutationObserver;
  readonly #root: HTMLElement;
  readonly #known = new Map<string, string[] | null>();
  readonly #queue = new Set<Node>();
  #running: Promise<void> | null = null;
  #stopped = false;

  constructor(root: HTMLElement, options: RespellerOptions) {
    this.#root = root;
    this.#options = options;
    this.#renderer = new Renderer(root.ownerDocument);
    this.#observer = new MutationObserver((records) => this.#onMutations(records));
  }

  start(): Promise<void> {
    this.#observer.observe(this.#root, { childList: true, characterData: true, subtree: true });
    this.#queue.add(this.#root);
    return this.#run();
  }

  stop(): void {
    this.#stopped = true;
    this.#observer.disconnect();
    this.#renderer.destroy();
  }

  #onMutations(records: MutationRecord[]): void {
    for (const { type, target, addedNodes, removedNodes } of records) {
      if (type === 'characterData') {
        const text = target as Text;
        if (this.#renderer.isAnchor(text)) {
          if (text.data === '') continue;
          this.#renderer.discard(text);
        }
        this.#queue.add(text);
        continue;
      }
      // A moved node shows up as removed too, but is back in the page by now.
      for (const node of removedNodes) {
        if (this.#renderer.isAnchor(node) && !node.isConnected) this.#renderer.discard(node);
      }
      for (const node of addedNodes) this.#queue.add(node);
    }
    if (this.#queue.size > 0) void this.#run();
  }

  #run(): Promise<void> {
    this.#running ??= this.#drain().finally(() => {
      this.#running = null;
    });
    return this.#running;
  }

  async #drain(): Promise<void> {
    while (this.#queue.size > 0 && !this.#stopped) {
      const roots = [...this.#queue].filter((node) => node.isConnected);
      this.#queue.clear();
      const blocks = roots.flatMap(collectBlocks);
      for (let i = 0; i < blocks.length && !this.#stopped; i += BLOCKS_PER_BATCH) {
        await this.#respell(blocks.slice(i, i + BLOCKS_PER_BATCH));
        await nextTask();
      }
    }
  }

  async #respell(blocks: Block[]): Promise<void> {
    const jobs = blocks.map(readBlock).filter((job) => job.sentences.length > 0);
    const missing = new Set<string>();
    for (const { sentences } of jobs) {
      for (const { words } of sentences) for (const { key } of words) if (!this.#known.has(key)) missing.add(key);
    }
    if (missing.size > 0) {
      const words = [...missing];
      const found = await this.#options.lookup(words);
      for (const word of words) this.#known.set(word, Object.hasOwn(found, word) ? found[word]! : null);
    }
    if (this.#stopped) return;

    // Handle what the page did meanwhile, then hide our own changes from the observer.
    this.#onMutations(this.#observer.takeRecords());
    for (const job of jobs) this.#apply(job);
    this.#observer.takeRecords();
  }

  #apply({ nodes, text, sentences }: Job): void {
    const unchanged = nodes.every((n) => n.isConnected) && nodes.map((n) => n.data).join('') === text;
    if (!unchanged) return;

    const all = sentences.flatMap(({ text: sentence, words, offset }) => {
      const keys = words.map((w) => w.key);
      return words.flatMap((word, at): Replacement[] => {
        const variants = this.#known.get(word.key);
        if (!variants || isAcronym(word.text, sentence)) return [];
        const ipa = pickPronunciation(word.key, variants, { words: keys, at });
        const result = ipa && this.#options.transliterate(ipa);
        if (!result || result.match < this.#options.minMatch) return [];
        return [{ start: offset + word.start, end: offset + word.end, text: matchCase(word.text, result.text), ipa }];
      });
    });

    let from = 0;
    for (const node of nodes) {
      const to = from + node.data.length;
      // A word that is split over two nodes ("<b>w</b>ord") fits in neither and stays as is.
      const own = all.filter((r) => r.start >= from && r.end <= to);
      this.#renderer.render(node, own.map((r) => ({ ...r, start: r.start - from, end: r.end - from })));
      from = to;
    }
  }
}

function readBlock({ element, nodes }: Block): Job {
  const text = nodes.map((n) => n.data).join('');
  const parts = [...segmenter.segment(text)];
  const english = judgeBlock(parts.map((p) => p.segment), declaresEnglish(element));
  const sentences = parts
    .filter((_, i) => english[i])
    .map((p) => ({ text: p.segment, words: findWords(p.segment), offset: p.index }));
  return { nodes, text, sentences };
}
