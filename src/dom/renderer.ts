import type { Tint } from '../shared/catalog.ts';
import { DARK_TEXT_BOOST } from '../shared/config.ts';
import { Finder } from './finder.ts';
import { ShadowStyles } from './shadow-styles.ts';
import { type Ends, endsOf, isShadowRoot, selectedIn, type Tree } from './trees.ts';

/** Colour shifts by script. */
export type Tints = ReadonlyMap<string, Tint>;

export interface Replacement {
  start: number;
  end: number;
  text: string;
  ipa: string;
  script: string;
}

interface Rendering {
  original: string;
  replacements: readonly Replacement[];
  container: HTMLElement;
  /** An empty text node at the end of the container, see `undoNormalize`. */
  canary: Text;
}

interface Place {
  node: Text;
  offset: number;
}

const NATIVE = 'data-cyren-native';

/**
 * Shows respelled words without changing the text itself. The original stays in
 * the page as real text at font size 0, and the respelling is a CSS pseudo-element.
 * Copying, screen readers and read-aloud extensions all get the original.
 *
 * The page's own text node is emptied and kept in place as an "anchor" right
 * before the container, because frameworks such as React hold on to it: they
 * would crash if it were gone, and updating or removing it has to keep working.
 *
 * A node that leaves the page gets its text back at once. So nothing outside the
 * page has to be tracked, and it is intact if the page uses it again.
 */
export class Renderer {
  readonly #anchors = new WeakMap<Text, Rendering>();
  readonly #owners = new WeakMap<Element, Text>();
  readonly #doc: Document;
  readonly #quietly: (change: () => void) => void;
  readonly #abort = new AbortController();
  /** The shadow roots that are part of the page. */
  readonly #shadows = new Set<ShadowRoot>();
  readonly #styles: ShadowStyles;
  readonly #finder: Finder;
  #selected = new Set<Element>();
  #marking = false;
  /** How many copies have the page's own text in place. */
  #lending = 0;
  #tints: Tints = new Map();

  /** `quietly` runs a change so that whoever watches the page does not take it for the page's own. */
  constructor(doc: Document, styles: string, quietly: (change: () => void) => void) {
    this.#doc = doc;
    this.#styles = new ShadowStyles(styles);
    this.#quietly = quietly;
    const signal = this.#abort.signal;
    this.#finder = new Finder(doc, () => this.#all('cyren-w'), quietly, signal);
    for (const type of ['copy', 'cut']) {
      doc.addEventListener(type, () => this.#handOver(), { capture: true, signal });
    }
    // Rich text carries computed styles, so it would come out invisible. A drag ends if its text leaves the page, so here only the styles go.
    doc.addEventListener('dragstart', () => this.#showNativeBriefly(), { capture: true, signal });
    doc.addEventListener('selectionchange', () => this.#scheduleMarking(), { signal });
  }

  /** Takes in a shadow root. Returns false if it was known already. */
  enter(root: ShadowRoot): boolean {
    if (this.#shadows.has(root)) return false;
    this.#shadows.add(root);
    this.unwrapCopies(root);
    return true;
  }

  /** Restores the shadow roots that left the page. Returns whether anything in them was respelled. */
  leaveDetached(): boolean {
    let any = false;
    for (const root of this.#shadows) if (!root.isConnected && this.#leave(root)) any = true;
    return any;
  }

  #leave(root: ShadowRoot): boolean {
    this.#shadows.delete(root);
    const any = this.restoreWithin(root);
    this.#styles.remove(root);
    return any;
  }

  #all(selector: string): HTMLElement[] {
    return [this.#doc, ...this.#shadows].flatMap((tree) => [...tree.querySelectorAll<HTMLElement>(selector)]);
  }

  /** Changes the colours of what is shown already, without respelling it. */
  setTints(tints: Tints): void {
    this.#tints = tints;
    this.#quietly(() => {
      for (const word of this.#all('cyren-w')) this.#paint(word);
    });
  }

  #paint(word: HTMLElement): void {
    const tint = this.#tints.get(word.dataset.script!);
    word.toggleAttribute('data-tinted', Boolean(tint && tint.strength > 0));
    if (!tint) return;
    word.style.setProperty('--cyren-hue', String(tint.hue));
    word.style.setProperty('--cyren-tint', `${tint.strength}%`);
    word.style.setProperty('--cyren-boost', String(DARK_TEXT_BOOST));
  }

  isAnchor(node: Node): node is Text {
    return this.#anchors.has(node as Text);
  }

  /** The text as the page wrote it. */
  textOf(node: Text): string {
    return this.#anchors.get(node)?.original ?? node.data;
  }

  /** `translated` keeps the browser from translating a text again, because it was changed. */
  render(node: Text, replacements: readonly Replacement[], translated = false): void {
    const old = this.#anchors.get(node);
    if (old && sameReplacements(old.replacements, replacements)) return;
    this.restore(node);
    if (replacements.length === 0 || !node.parentNode) return;

    const original = node.data;
    const container = this.#doc.createElement('cyren-t');
    if (translated) container.translate = false;
    let at = 0;
    for (const { start, end, text, ipa, script } of replacements) {
      if (start > at) container.append(original.slice(at, start));
      const word = this.#doc.createElement('cyren-w');
      word.dataset.cyren = text;
      word.dataset.ipa = ipa;
      word.dataset.script = script;
      this.#paint(word);
      const source = this.#doc.createElement('cyren-o');
      source.textContent = original.slice(start, end);
      word.append(source);
      this.#finder.add(word);
      container.append(word);
      at = end;
    }
    if (at < original.length) container.append(original.slice(at));
    const canary = this.#doc.createTextNode('');
    container.append(canary);
    this.#attach(node, { original, replacements, container, canary });
  }

  /**
   * `normalize()` deletes empty text nodes, and so the page's own. That looks like the
   * page removing its text, except that our empty node in the container is gone as well.
   * Puts such text back as the page had it, and returns its nodes. All at once, because
   * reading the selection after each change can make the browser lay out the page again.
   */
  undoNormalize(removed: Iterable<Node>): Text[] {
    const lost = [...new Set(removed)].filter((node): node is Text => {
      const rendering = this.#anchors.get(node as Text);
      return Boolean(rendering && !node.parentNode && !rendering.canary.parentNode && rendering.container.parentNode);
    });
    if (lost.length === 0) return lost;
    this.keepSelection(() => {
      for (const node of lost) {
        this.#anchors.get(node)!.container.before(node);
        this.restore(node);
      }
    });
    return lost;
  }

  /** Gives a text node its original text back. */
  restore(node: Text): void {
    const rendering = this.#anchors.get(node);
    if (!rendering) return;
    this.forget(node);
    node.data = rendering.original;
  }

  /** Drops the respelling of a text node that the page itself wrote to. */
  forget(node: Text): void {
    this.#anchors.get(node)?.container.remove();
    this.#anchors.delete(node);
  }

  /** Restores everything inside an element and the shadow roots in it. */
  restoreAcross(root: Element | ShadowRoot): void {
    this.restoreWithin(root);
    if (this.#shadows.size === 0) return;
    // From the element down, as it is mostly a small one on a page that can have thousands of shadow roots.
    if (root instanceof Element && root.shadowRoot) this.restoreAcross(root.shadowRoot);
    for (const { shadowRoot } of root.querySelectorAll('*')) if (shadowRoot) this.restoreAcross(shadowRoot);
  }

  /** Restores everything inside a part of one tree, including copies the page made of respelled text. Returns whether there was anything. */
  restoreWithin(root: Element | ShadowRoot): boolean {
    const containers = containersIn(root);
    for (const container of containers) {
      const anchor = this.#owners.get(container);
      if (anchor && this.#anchors.get(anchor)?.container === container) this.restore(anchor);
      else unwrap(container);
    }
    return containers.length > 0;
  }

  /** Turns respelled text that the page cloned or inserted as HTML back into plain text. */
  unwrapCopies(root: Element | ShadowRoot): void {
    for (const container of containersIn(root)) if (!this.#owners.has(container)) unwrap(container);
  }

  /** The text node a container was made for. */
  ownerOf(container: Node): Text | undefined {
    return this.#owners.get(container as Element);
  }

  /** Moves the respelling back to its text node if something got between them. */
  reattach(node: Text): void {
    const container = this.#anchors.get(node)?.container;
    if (container && node.nextSibling !== container) node.after(container);
  }

  destroy(): void {
    this.#abort.abort();
    this.restoreWithin(this.#doc.documentElement);
    for (const root of [...this.#shadows]) this.#leave(root);
  }

  /** Runs a change to text nodes and puts a selection that touches them back in place. */
  keepSelection(change: () => void): void {
    const selectAgain = this.#rememberSelection();
    change();
    selectAgain();
  }

  /** By its places in the original text, so that it can be found again however that is shown. */
  #rememberSelection(): () => void {
    const selection = this.#doc.getSelection();
    if (selection && selection.rangeCount > 1) return this.#rememberRanges(selection);
    const ends = endsOf(this.#doc, this.#shadows);
    if (!ends) return () => {};
    const from = this.#locate(...ends.anchor);
    const to = this.#locate(...ends.focus);
    return () => {
      const now = endsOf(this.#doc, this.#shadows);
      const anchor = from ? this.#resolve(from) : (now?.anchor ?? ends.anchor);
      const focus = to ? this.#resolve(to) : (now?.focus ?? ends.focus);
      const moved = !now || [...anchor, ...focus].some((x, i) => x !== [...now.anchor, ...now.focus][i]);
      if (moved && anchor[0].isConnected && focus[0].isConnected) this.#doc.getSelection()?.setBaseAndExtent(...anchor, ...focus);
    };
  }

  /** The same for several places, which only Firefox can have selected at once. */
  #rememberRanges(selection: Selection): () => void {
    const ranges = rangesOf(selection);
    const places = ranges.map((r) => [this.#locate(r.startContainer, r.startOffset), this.#locate(r.endContainer, r.endOffset)] as const);
    return () => {
      const now = ranges.map((range, i) => {
        const [from, to] = places[i]!;
        const kept = this.#doc.createRange();
        kept.setStart(...(from ? this.#resolve(from) : [range.startContainer, range.startOffset] as const));
        kept.setEnd(...(to ? this.#resolve(to) : [range.endContainer, range.endOffset] as const));
        return kept;
      });
      const same = selection.rangeCount === now.length && rangesOf(selection).every((range, i) =>
        range.compareBoundaryPoints(Range.START_TO_START, now[i]!) === 0 && range.compareBoundaryPoints(Range.END_TO_END, now[i]!) === 0);
      if (same) return;
      selection.removeAllRanges();
      for (const range of now) selection.addRange(range);
    };
  }

  /** The ends of each place that is selected. */
  #allEnds(): Ends[] {
    const selection = this.#doc.getSelection();
    if (selection && selection.rangeCount > 1) {
      return rangesOf(selection).map((range) => {
        const start: Ends['start'] = [range.startContainer, range.startOffset];
        const end: Ends['end'] = [range.endContainer, range.endOffset];
        return { anchor: start, focus: end, start, end };
      });
    }
    const ends = endsOf(this.#doc, this.#shadows);
    return ends ? [ends] : [];
  }

  #attach(node: Text, rendering: Rendering): void {
    const tree = node.getRootNode();
    if (isShadowRoot(tree)) this.#styles.ensure(tree);
    node.after(rendering.container);
    node.data = '';
    this.#anchors.set(node, rendering);
    this.#owners.set(rendering.container, node);
  }

  /** Expresses a selection end as an offset in the original text of a node. */
  #locate(node: Node, offset: number): Place | null {
    const element = node instanceof Element ? node : node.parentElement;
    const container = element?.closest('cyren-t');
    const anchor = container && this.#owners.get(container);
    if (anchor) {
      const range = this.#doc.createRange();
      range.setStart(container, 0);
      range.setEnd(node, offset);
      return { node: anchor, offset: range.toString().length };
    }
    if (node instanceof Text) return { node, offset };
    const before = offset > 0 ? node.childNodes[offset - 1] : undefined;
    const text = before && (this.#owners.get(before as Element) ?? before);
    return text instanceof Text ? { node: text, offset: this.textOf(text).length } : null;
  }

  #resolve({ node, offset }: Place): [Node, number] {
    const container = this.#anchors.get(node)?.container;
    if (!container) return [node, Math.min(offset, node.length)];
    const walker = this.#doc.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    let last: Text | null = null;
    while (walker.nextNode()) {
      last = walker.currentNode as Text;
      if (offset <= last.length) return [last, offset];
      offset -= last.length;
    }
    return last ? [last, last.length] : [container, 0];
  }

  /**
   * Puts the page's own text in place while the browser collects a copy, so that no trace of ours gets into it.
   * Only what is selected, as a long page takes seconds to be laid out anew.
   */
  #handOver(): void {
    const lent = new Map<Text, Rendering>();
    for (const ends of this.#allEnds()) {
      for (const { container } of this.#selectedContainers(ends)) {
        const node = this.#owners.get(container);
        const rendering = node && this.#anchors.get(node);
        if (rendering) lent.set(node, rendering);
      }
    }
    if (lent.size === 0) return;
    const change = (apply: () => void): void => this.#quietly(() => this.keepSelection(apply));
    const selectAgain = this.#rememberSelection();
    this.#lending++;
    change(() => {
      for (const node of lent.keys()) this.restore(node);
    });
    const giveBack = (): void => change(() => {
      for (const [node, rendering] of lent) {
        // Not if the page has changed the text, or has split it to mark where the copy begins.
        if (node.isConnected && node.data === rendering.original && !this.#anchors.has(node)) this.#attach(node, rendering);
      }
    });
    let early = false;
    const frame = requestAnimationFrame(() => {
      // So that the browser does not paint the original.
      if (this.#abort.signal.aborted) return;
      early = true;
      giveBack();
    });
    // The page may put things back after a copy as well, as Wikipedia does. Its timer started after the first one, and so comes before the second.
    setTimeout(() => setTimeout(() => {
      cancelAnimationFrame(frame);
      this.#lending--;
      if (this.#abort.signal.aborted) return;
      giveBack();
      // What the page kept of the selection did not fit any more. If there is none now, the page wanted that.
      if (early && this.#doc.getSelection()?.isCollapsed === false) this.#quietly(selectAgain);
      this.#scheduleMarking();
    }, 0), 0);
  }

  /** The element of the page that holds all that is selected. */
  aroundSelection(): Element | null {
    const ends = endsOf(this.#doc, this.#shadows);
    const range = ends && selectedIn(this.#doc, ends);
    if (!range) return null;
    const node = range.commonAncestorContainer;
    const element = node instanceof Element ? node : (node.parentElement ?? this.#doc.documentElement);
    return element.closest('cyren-t')?.parentElement ?? element;
  }

  isSelected(node: Node): boolean {
    const ends = endsOf(this.#doc, this.#shadows);
    return Boolean(ends && selectedIn(node.getRootNode() as Tree, ends)?.intersectsNode(node));
  }

  /** The selected text as it is shown. A word of which only a part is selected counts as a whole. */
  selectedText(): string {
    const ends = endsOf(this.#doc, this.#shadows);
    if (!ends) return '';
    const words = [...this.#selectedContainers(ends)].flatMap(({ container, range }) =>
      [...container.querySelectorAll<HTMLElement>('cyren-w')].filter((word) => range.intersectsNode(word)));
    const originals = words.map((word) => word.textContent);
    const show = (texts: string[]): void => words.forEach((word, i) => (word.firstElementChild!.textContent = texts[i]!));
    let text = '';
    // The browser knows best where lines end and what is hidden, so it reads the respelled words in place of the original ones.
    this.#quietly(() => this.keepSelection(() => {
      const wordAt = (node: Node): Element | null => (node instanceof Element ? node : node.parentElement)?.closest('cyren-w') ?? null;
      const [first, last] = [wordAt(ends.start[0]), wordAt(ends.end[0])];
      show(words.map((word) => word.dataset.cyren!));
      const range = this.#doc.createRange();
      first ? range.setStartBefore(first) : range.setStart(...ends.start);
      last ? range.setEndAfter(last) : range.setEnd(...ends.end);
      const selection = this.#doc.getSelection()!;
      selection.removeAllRanges();
      selection.addRange(range);
      text = selection.toString() || range.toString();
      show(originals);
    }));
    return text;
  }

  *#selectedContainers(ends: Ends): Generator<{ container: Element; range: Range }> {
    for (const tree of [this.#doc, ...this.#shadows] as Tree[]) {
      const range = selectedIn(tree, ends);
      if (!range || range.collapsed) continue;
      const scope = range.commonAncestorContainer;
      const around = (scope instanceof Element ? scope : scope.parentElement)?.closest('cyren-t');
      const within = scope instanceof Text ? (scope.parentElement ?? tree) : (scope as ParentNode);
      for (const container of around ? [around] : within.querySelectorAll('cyren-t')) {
        if (range.intersectsNode(container)) yield { container, range };
      }
    }
  }

  #showNativeBriefly(): void {
    const root = this.#doc.documentElement;
    root.setAttribute(NATIVE, '');
    this.#styles.showNative(true);
    this.#finder.showNative(true);
    this.#beforeNextPaint(() => {
      root.removeAttribute(NATIVE);
      this.#styles.showNative(false);
      this.#finder.showNative(false);
    });
  }

  /** Runs once the event is over and the browser has done its part, but before anything of it is seen. */
  #beforeNextPaint(change: () => void): void {
    const once = (): void => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      change();
    };
    const timer = setTimeout(once, 0);
    // The browser may paint before the timer. In a tab that is hidden there are no frames.
    const frame = requestAnimationFrame(once);
  }

  #scheduleMarking(): void {
    if (this.#marking) return;
    this.#marking = true;
    requestAnimationFrame(() => {
      this.#marking = false;
      // Otherwise the words would lose their mark for a moment.
      if (this.#lending === 0) this.#markSelection();
    });
  }

  // Text at font size 0 has no visible selection highlight, so words get their own.
  #markSelection(): void {
    const now = new Set<Element>();
    for (const ends of this.#allEnds()) {
      for (const { container, range } of this.#selectedContainers(ends)) {
        for (const word of container.querySelectorAll('cyren-w')) if (range.intersectsNode(word)) now.add(word);
      }
    }
    for (const word of this.#selected) if (!now.has(word)) word.removeAttribute('data-selected');
    for (const word of now) if (!this.#selected.has(word)) word.setAttribute('data-selected', '');
    this.#selected = now;
  }
}

const rangesOf = (selection: Selection): Range[] => Array.from({ length: selection.rangeCount }, (_, i) => selection.getRangeAt(i));

function containersIn(root: Element | ShadowRoot): Element[] {
  return root instanceof Element && root.matches('cyren-t') ? [root] : [...root.querySelectorAll('cyren-t')];
}

function unwrap(container: Element): void {
  const text = container.textContent;
  const anchor = container.previousSibling;
  // A clone brings the emptied text node along.
  if (anchor instanceof Text && anchor.data === '') {
    anchor.data = text;
    container.remove();
  } else {
    container.replaceWith(text);
  }
}

function sameReplacements(a: readonly Replacement[], b: readonly Replacement[]): boolean {
  return a.length === b.length && a.every((x, i) => x.start === b[i]!.start && x.end === b[i]!.end && x.text === b[i]!.text && x.ipa === b[i]!.ipa && x.script === b[i]!.script);
}
