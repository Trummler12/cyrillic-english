/** How many words are prepared at once. */
const PART = 400;
/** The original gets as small as it takes to fit in the place of the respelling, but not smaller than this. */
const SMALLEST = 0.5;

const CSS = `
span {
  line-height: 0;
  color: transparent;
  text-shadow: none;
  white-space: nowrap;
}
.original {
  font-size: calc(var(--cyren-em) * var(--scale));
  letter-spacing: calc(var(--cyren-em) * var(--gap));
  /* The mark has to cover the word, whose own colour may be too light for it. */
  position: relative;
}
/* Takes back the width of the original. More than that would make buttons and columns too narrow. */
.original + .back { margin-left: calc(var(--cyren-em) * var(--width) * -1); }
.annotation {
  display: ruby-text;
  margin: -1em 0;
  font-size: var(--cyren-em);
}
/* From above the word down to its line. Moved by its position it would make the line higher. */
.respelling { vertical-align: -0.8em; }
.respelling + .back { margin-left: -99em; }
::selection { background: transparent; color: transparent; }
`;

/** Leaves nothing but the original. */
const NATIVE_CSS = '.annotation { display: none; }';

/** Sizes for a font size of 1. */
interface Fit {
  /** Of the letters of the original. */
  scale: number;
  /** Between them. */
  gap: number;
  /** Of the original, with both. An estimate at first, as browsers round the widths of small letters in different ways. */
  width: number;
  /** The font size in pixels. */
  em: number;
}

/** What is left to put right once the browser has laid out a word. */
interface Prepared {
  word: HTMLElement;
  original: HTMLElement;
  back: HTMLElement;
  fit: Fit;
}

/**
 * Lets the search of Chrome find both spellings of a word and mark it where it stands.
 *
 * Chrome does not search pseudo-elements, and marks the original at its own size, which is none.
 * So both spellings stand once more in the place of the word, without colour and without taking
 * space. Chrome paints what it finds in black on its mark, and so shows what was searched for.
 * The respelling is a ruby annotation of the original, as Chrome searches the two separately:
 * it does not get in the way of a search for several words. The respelling is in a closed shadow
 * root, where the page and screen readers do not meet it.
 *
 * All this only once someone searches, as a page with thousands of words then takes several
 * times as long to lay out.
 */
export class Finder {
  readonly #doc: Document;
  readonly #quietly: (change: () => void) => void;
  readonly #signal: AbortSignal;
  #waiting = new Set<HTMLElement>();
  #searching = false;
  #prepared: Prepared[] = [];
  #sheet: CSSStyleSheet | undefined;
  #pen: CanvasRenderingContext2D | null | undefined;

  /** `words` gives all respelled words of the page. */
  constructor(doc: Document, words: () => Iterable<HTMLElement>, quietly: (change: () => void) => void, signal: AbortSignal) {
    this.#doc = doc;
    this.#quietly = quietly;
    this.#signal = signal;
    doc.defaultView?.addEventListener('keydown', (e) => {
      if (this.#searching || !isSearchKey(e)) return;
      this.#searching = true;
      for (const word of words()) this.#waiting.add(word);
      this.#work();
      doc.addEventListener('dblclick', (e) => this.#selectWord(e), { capture: true, signal });
    }, { capture: true, signal });
  }

  /** Takes in a word that is about to be shown. */
  add(word: HTMLElement): void {
    if (!this.#searching) return;
    if (this.#waiting.size === 0) setTimeout(() => this.#work(), 0);
    this.#waiting.add(word);
  }

  /** Shows the original words instead of the respelled ones. */
  showNative(on: boolean): void {
    this.#sheet?.replaceSync(on ? NATIVE_CSS : CSS);
  }

  /** In parts, so that the page keeps reacting. */
  #work(): void {
    if (this.#signal.aborted) return;
    const part: HTMLElement[] = [];
    for (const word of this.#waiting) {
      if (part.length === PART) break;
      this.#waiting.delete(word);
      if (word.isConnected) part.push(word);
    }
    // First all sizes and then all changes, or else the browser would lay out the page for every word.
    const last = this.#prepared.map(({ word, original, fit }) => widthOf(original, word) / fit.em);
    const fits = part.map((word) => this.#measure(word));
    this.#prepared.forEach(({ back, fit }, i) => {
      // None if the page hides it at the moment.
      if (last[i] && Math.abs(last[i] - fit.width) > 0.0005) back.style.setProperty('--width', last[i].toFixed(4));
    });
    this.#quietly(() => { this.#prepared = part.map((word, i) => this.#prepare(word, fits[i]!)); });
    if (this.#waiting.size > 0 || part.length > 0) setTimeout(() => this.#work(), 0);
  }

  #measure(word: HTMLElement): Fit {
    const { font, fontSize, letterSpacing } = getComputedStyle(word);
    const em = parseFloat(fontSize) || 1;
    this.#pen ??= this.#doc.createElement('canvas').getContext('2d');
    const pen = this.#pen;
    if (pen) pen.font = font;
    const lengthOf = (text: string, spacing = 0): number => {
      if (!pen) return 0;
      pen.letterSpacing = `${spacing}px`;
      return pen.measureText(text).width;
    };
    // The page may hide the word at the moment.
    const width = widthOf(word) || lengthOf(word.dataset.cyren!, parseFloat(letterSpacing) || 0);
    const original = word.textContent;
    const own = lengthOf(original);
    const scale = own ? Math.min(1, Math.max(SMALLEST, width / own)) : 1;
    // Signs that combine into one letter count once.
    const gaps = Math.round((lengthOf(original, 100) - own) / 100) || 1;
    return { scale, gap: Math.max(0, width - own * scale) / gaps / em, width: Math.max(width, own * scale) / em, em };
  }

  #prepare(word: HTMLElement, fit: Fit): Prepared {
    const source = word.firstElementChild as HTMLElement;
    const root = source.attachShadow({ mode: 'closed' });
    this.#sheet ??= this.#createSheet();
    root.adoptedStyleSheets = [this.#sheet];
    const original = this.#span('original', this.#doc.createElement('slot'));
    original.style.setProperty('--scale', fit.scale.toFixed(4));
    original.style.setProperty('--gap', fit.gap.toFixed(4));
    const back = this.#span('back');
    back.style.setProperty('--width', fit.width.toFixed(4));
    const annotation = this.#span('annotation', this.#span('respelling', word.dataset.cyren!), this.#span('back'));
    annotation.setAttribute('aria-hidden', 'true');
    root.append(original, back, annotation);
    word.dataset.findable = '';
    return { word, original, back, fit };
  }

  #span(name: string, ...content: (string | Node)[]): HTMLElement {
    const span = this.#doc.createElement('span');
    span.className = name;
    span.append(...content);
    return span;
  }

  /** Chrome comes away with nothing selected if a word has an annotation. */
  #selectWord({ clientX, clientY }: MouseEvent): void {
    const selection = this.#doc.getSelection();
    if (!selection || selection.toString().trim() !== '') return;
    const source = this.#doc.caretPositionFromPoint?.(clientX, clientY)?.offsetNode.parentElement;
    if (source?.matches('cyren-w[data-findable] > cyren-o')) selection.selectAllChildren(source);
  }

  #createSheet(): CSSStyleSheet {
    const sheet = new this.#doc.defaultView!.CSSStyleSheet();
    sheet.replaceSync(CSS);
    return sheet;
  }
}

/** The width in the pixels of the page, also where the page shows a part of itself larger or smaller. */
function widthOf(element: HTMLElement, word = element): number {
  const width = [...element.getClientRects()].reduce((sum, rect) => sum + rect.width, 0);
  const outer = word.closest('cyren-t')?.parentElement;
  const scale = outer?.offsetWidth ? outer.getBoundingClientRect().width / outer.offsetWidth : 1;
  // The width of an element is rounded, that of a text is not.
  return Math.abs(scale - 1) < 0.02 ? width : width / scale;
}

/**
 * Ctrl+F, Ctrl+G and F3, on a Mac with the command key. By their place as well, as the key F is
 * "а" on a Russian keyboard, which is needed to type the respelling.
 */
function isSearchKey({ key, code, ctrlKey, metaKey }: KeyboardEvent): boolean {
  return key === 'F3' || ((ctrlKey || metaKey) && (/^[fg]$/i.test(key) || /^Key[FG]$/.test(code)));
}
