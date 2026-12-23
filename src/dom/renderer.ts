export interface Replacement {
  start: number;
  end: number;
  text: string;
  ipa: string;
}

const NATIVE = 'data-cyren-native';

/**
 * Shows respelled words without changing the text itself. The original stays in
 * the page as real text at font size 0, and the respelling is a CSS pseudo-element.
 * Copying, screen readers, read-aloud extensions and page scripts all get the original.
 *
 * The page's own text node is emptied and kept in place as an "anchor", because
 * frameworks such as React hold on to it: they would crash if it were gone, and
 * updating or removing it has to keep working.
 */
export class Renderer {
  readonly #rendered = new Map<Text, { original: string; container: HTMLElement }>();
  readonly #doc: Document;
  readonly #abort = new AbortController();
  #selected = new Set<Element>();

  constructor(doc: Document) {
    this.#doc = doc;
    const signal = this.#abort.signal;
    // Rich text copies carry computed styles, so a paste would come out invisible
    // unless the page is unstyled at the moment the browser collects them.
    for (const type of ['copy', 'cut', 'dragstart']) {
      doc.addEventListener(type, () => this.#showNativeBriefly(), { capture: true, signal });
    }
    doc.addEventListener('selectionchange', () => this.#markSelection(), { signal });
  }

  render(node: Text, replacements: readonly Replacement[]): void {
    if (replacements.length === 0 || !node.parentNode) return;
    const original = node.data;
    const container = this.#doc.createElement('cyren-t');
    let at = 0;
    for (const { start, end, text, ipa } of replacements) {
      if (start > at) container.append(original.slice(at, start));
      const word = this.#doc.createElement('cyren-w');
      word.dataset.cyren = text;
      word.dataset.ipa = ipa;
      const source = this.#doc.createElement('cyren-o');
      source.textContent = original.slice(start, end);
      word.append(source);
      container.append(word);
      at = end;
    }
    if (at < original.length) container.append(original.slice(at));
    node.after(container);
    node.data = '';
    this.#rendered.set(node, { original, container });
  }

  isAnchor(node: Node): node is Text {
    return this.#rendered.has(node as Text);
  }

  /** Drops the respelling of a node that the page itself changed or removed. */
  discard(node: Text): void {
    this.#rendered.get(node)?.container.remove();
    this.#rendered.delete(node);
  }

  restoreAll(): void {
    for (const [node, { original, container }] of this.#rendered) {
      if (node.data === '') node.data = original;
      container.remove();
    }
    this.#rendered.clear();
  }

  destroy(): void {
    this.restoreAll();
    this.#abort.abort();
  }

  #showNativeBriefly(): void {
    const root = this.#doc.documentElement;
    root.setAttribute(NATIVE, '');
    setTimeout(() => root.removeAttribute(NATIVE), 0);
  }

  // Text at font size 0 has no visible selection highlight, so words get their own.
  #markSelection(): void {
    const selection = this.#doc.getSelection();
    const now = new Set<Element>();
    if (selection && !selection.isCollapsed && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      const scope = range.commonAncestorContainer;
      const element = scope instanceof Element ? scope : scope.parentElement;
      for (const word of element?.querySelectorAll('cyren-w') ?? []) {
        if (range.intersectsNode(word)) now.add(word);
      }
      const own = element?.closest('cyren-w');
      if (own) now.add(own);
    }
    for (const word of this.#selected) if (!now.has(word)) word.removeAttribute('data-selected');
    for (const word of now) word.setAttribute('data-selected', '');
    this.#selected = now;
  }
}
