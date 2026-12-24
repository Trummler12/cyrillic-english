import type { Tint } from '../shared/catalog.ts';
import { DARK_TEXT_BOOST } from '../shared/config.ts';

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
  #selected = new Set<Element>();
  #marking = false;
  #tints: Tints = new Map();

  /** `quietly` runs a change so that whoever watches the page does not take it for the page's own. */
  constructor(doc: Document, quietly: (change: () => void) => void) {
    this.#doc = doc;
    this.#quietly = quietly;
    const signal = this.#abort.signal;
    for (const type of ['copy', 'cut']) {
      doc.addEventListener(type, () => this.#handOver(), { capture: true, signal });
    }
    // Rich text carries computed styles, so it would come out invisible unless the
    // page is unstyled at the moment the browser collects it.
    for (const type of ['copy', 'cut', 'dragstart']) {
      doc.addEventListener(type, () => this.#showNativeBriefly(), { capture: true, signal });
    }
    doc.addEventListener('selectionchange', () => this.#scheduleMarking(), { signal });
  }

  /** Changes the colours of what is shown already, without respelling it. */
  setTints(tints: Tints): void {
    this.#tints = tints;
    this.#quietly(() => {
      for (const word of this.#doc.querySelectorAll<HTMLElement>('cyren-w')) this.#paint(word);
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

  render(node: Text, replacements: readonly Replacement[]): void {
    const old = this.#anchors.get(node);
    if (old && sameReplacements(old.replacements, replacements)) return;
    this.restore(node);
    if (replacements.length === 0 || !node.parentNode) return;

    const original = node.data;
    const container = this.#doc.createElement('cyren-t');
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
      container.append(word);
      at = end;
    }
    if (at < original.length) container.append(original.slice(at));
    this.#attach(node, { original, replacements, container });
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

  /** Restores everything inside an element, including copies the page made of respelled text. Returns whether there was anything. */
  restoreWithin(root: Element): boolean {
    const containers = containersIn(root);
    for (const container of containers) {
      const anchor = this.#owners.get(container);
      if (anchor && this.#anchors.get(anchor)?.container === container) this.restore(anchor);
      else unwrap(container);
    }
    return containers.length > 0;
  }

  /** Turns respelled text that the page cloned or inserted as HTML back into plain text. */
  unwrapCopies(root: Element): void {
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
  }

  /** Runs a change to text nodes and puts a selection that touches them back in place. */
  keepSelection(change: () => void): void {
    const selection = this.#doc.getSelection();
    if (!selection || selection.isCollapsed) return change();
    const { anchorNode, anchorOffset, focusNode, focusOffset } = selection;
    const from = this.#locate(anchorNode, anchorOffset);
    const to = this.#locate(focusNode, focusOffset);
    change();
    const [a, aAt] = from ? this.#resolve(from) : [selection.anchorNode, selection.anchorOffset];
    const [f, fAt] = to ? this.#resolve(to) : [selection.focusNode, selection.focusOffset];
    const moved = a !== selection.anchorNode || aAt !== selection.anchorOffset || f !== selection.focusNode || fAt !== selection.focusOffset;
    if (moved && a?.isConnected && f?.isConnected) selection.setBaseAndExtent(a, aAt, f, fAt);
  }

  #attach(node: Text, rendering: Rendering): void {
    node.after(rendering.container);
    node.data = '';
    this.#anchors.set(node, rendering);
    this.#owners.set(rendering.container, node);
  }

  /** Expresses a selection end as an offset in the original text of a node. */
  #locate(node: Node | null, offset: number): Place | null {
    if (!node) return null;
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

  /** Puts the page's own text in place while the browser collects a copy, so that no trace of ours gets into it. */
  #handOver(): void {
    const selection = this.#doc.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) return;
    const range = selection.getRangeAt(0);
    const lent: [Text, Rendering][] = [];
    for (const container of this.#doc.querySelectorAll('cyren-t')) {
      const node = this.#owners.get(container);
      const rendering = node && this.#anchors.get(node);
      if (rendering && range.intersectsNode(container)) lent.push([node, rendering]);
    }
    const change = (apply: () => void): void => this.#quietly(() => this.keepSelection(apply));
    change(() => {
      for (const [node] of lent) this.restore(node);
    });
    setTimeout(() => {
      if (this.#abort.signal.aborted) return;
      change(() => {
        for (const [node, rendering] of lent) {
          if (node.isConnected && node.data === rendering.original) this.#attach(node, rendering);
        }
      });
    }, 0);
  }

  #showNativeBriefly(): void {
    const root = this.#doc.documentElement;
    root.setAttribute(NATIVE, '');
    setTimeout(() => root.removeAttribute(NATIVE), 0);
  }

  #scheduleMarking(): void {
    if (this.#marking) return;
    this.#marking = true;
    requestAnimationFrame(() => {
      this.#marking = false;
      this.#markSelection();
    });
  }

  // Text at font size 0 has no visible selection highlight, so words get their own.
  #markSelection(): void {
    const selection = this.#doc.getSelection();
    const now = new Set<Element>();
    if (selection && !selection.isCollapsed && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      const scope = range.commonAncestorContainer;
      const element = scope instanceof Element ? scope : scope.parentElement;
      const around = element?.closest('cyren-t');
      for (const container of around ? [around] : (element?.querySelectorAll('cyren-t') ?? [])) {
        if (!range.intersectsNode(container)) continue;
        for (const word of container.querySelectorAll('cyren-w')) if (range.intersectsNode(word)) now.add(word);
      }
    }
    for (const word of this.#selected) if (!now.has(word)) word.removeAttribute('data-selected');
    for (const word of now) if (!this.#selected.has(word)) word.setAttribute('data-selected', '');
    this.#selected = now;
  }
}

function containersIn(root: Element): Element[] {
  return root.matches('cyren-t') ? [root] : [...root.querySelectorAll('cyren-t')];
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
