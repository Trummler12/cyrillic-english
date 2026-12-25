/** Gives shadow roots the styles of respelled words, as those of the page do not reach into them. */
export class ShadowStyles {
  readonly #css: string;
  readonly #own = new Map<ShadowRoot, HTMLStyleElement>();
  #shared: CSSStyleSheet | null = null;
  /** The roots that have the shared sheet; any other may not even let it be looked up. */
  readonly #sharing = new WeakSet<ShadowRoot>();

  constructor(css: string) {
    // Inside a shadow root nothing matches "html"; `showNative` does that part.
    this.#css = css.replaceAll('html:not([data-cyren-native]) ', '');
    try {
      this.#shared = new CSSStyleSheet();
      this.#shared.replaceSync(this.#css);
    } catch {
      this.#shared = null;
    }
  }

  /** Also repairs what the page has overwritten in the meantime. */
  ensure(root: ShadowRoot): void {
    if (this.#shared) {
      try {
        if (!root.adoptedStyleSheets.includes(this.#shared)) root.adoptedStyleSheets = [...root.adoptedStyleSheets, this.#shared];
        this.#sharing.add(root);
        return;
      } catch {
        // Firefox has kept content scripts from this; an element of our own does the same.
        this.#shared = null;
      }
    }
    let style = this.#own.get(root);
    if (style?.parentNode === root) return;
    style ??= root.ownerDocument.createElement('style');
    style.textContent = this.#css;
    this.#own.set(root, style);
    root.append(style);
  }

  remove(root: ShadowRoot): void {
    this.#own.get(root)?.remove();
    this.#own.delete(root);
    const shared = this.#shared;
    if (shared && this.#sharing.delete(root)) root.adoptedStyleSheets = root.adoptedStyleSheets.filter((sheet) => sheet !== shared);
  }

  /** Shows the original words instead of the respelled ones. */
  showNative(on: boolean): void {
    if (this.#shared) this.#shared.disabled = on;
    for (const { sheet } of this.#own.values()) if (sheet) sheet.disabled = on;
  }
}
