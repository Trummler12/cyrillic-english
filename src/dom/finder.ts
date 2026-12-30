import { BLANK_WIDTH, createBlankFont, familyOf, type Height } from './blank-font.ts';

/** How many words are prepared at once: few at first, so that the page reacts soon, and then more, as the browser lays out all of the page after each part. */
const PART = { first: 400, most: 1600 };

const CSS = `
span {
  line-height: 0;
  /* Not just "transparent", as the colour of the mark is worked out from it. */
  color: rgb(from currentColor r g b / 0);
  text-shadow: none;
  white-space: nowrap;
}
span::search-text { color: rgb(from currentColor r g b / 0); }
.original {
  font-size: var(--cyren-em);
  letter-spacing: calc(var(--cyren-em) * var(--gap));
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
/* Annotations are painted last, so this mark covers the word, and has to show it itself. */
.respelling::search-text { color: rgb(from currentColor r g b / 1); }
:host-context([data-selected]) .respelling::search-text { background: transparent; color: transparent; }
.respelling + .back { margin-left: -99em; }
::selection { background: transparent; color: transparent; }
`;

/**
 * For the page itself, and all of its text, as one mark can span several elements. The marks of
 * Chrome are yellow and orange with black text, but a respelled word keeps its colour. So where
 * the text is light, the marks are dark. Not in page.css, as the build does not know ":current" there.
 */
const MARKS_CSS = `
::search-text {
  color: currentColor;
  background-color: oklch(from currentColor clamp(0.47, (0.65 - l) * 1000, 0.97) clamp(0.09, (0.65 - l) * 1000, 0.21) clamp(75, (0.65 - l) * 100000, 110) / 1);
}
::search-text:current {
  background-color: oklch(from currentColor clamp(0.56, (0.65 - l) * 1000, 0.77) 0.16 clamp(45, (0.65 - l) * 100000, 60) / 1);
}
`;

/** Leaves nothing but the original. */
const NATIVE_CSS = '.annotation { display: none; }';

/** Sizes for a font size of 1. */
interface Fit {
  /** Between the letters of the original, so that it gets as wide as the respelling. Below 0 if it is longer. */
  gap: number;
  /** Of the original, with the gaps. An estimate at first, as browsers round the widths of letters in different ways. */
  width: number;
  /** The font size in pixels. */
  em: number;
  /** In Firefox: the name of the empty font. */
  family?: string;
  /** In Firefox: the colour behind the word, if it has no shadow of its own. */
  behind?: string | undefined;
}

/** What is left to put right once Chrome has laid out a word. */
interface Prepared {
  word: HTMLElement;
  original: HTMLElement;
  back: HTMLElement;
  fit: Fit;
}

/**
 * Lets the search of the browser mark respelled words where they stand, and find both spellings.
 *
 * Firefox finds both by itself. But it marks the original at its own size, which is none, so there
 * the original gets its size back, in a font without shapes. The word is painted upon it.
 *
 * Chrome does not search pseudo-elements, and marks the original at its own size, which is none.
 * So both spellings stand once more in the place of the word, without colour and without taking
 * space. The mark for the original lies behind the word, which stays as it is. That for the
 * respelling shows the same letters in the same place.
 * The respelling is a ruby annotation of the original, as Chrome searches the two separately:
 * it does not get in the way of a search for several words. The respelling is in a closed shadow
 * root, where the page and screen readers do not meet it.
 *
 * All this only once someone searches, as a page with thousands of words then takes several
 * times as long to lay out. And not before Chrome 144, which cannot leave the original without
 * colour on the mark: both spellings would be seen there, one upon the other.
 */
export class Finder {
  readonly #doc: Document;
  readonly #quietly: (change: () => void) => void;
  readonly #signal: AbortSignal;
  #waiting = new Set<HTMLElement>();
  #searching = false;
  #size = PART.first;
  #prepared: Prepared[] = [];
  #sheet: CSSStyleSheet | undefined;
  #pen: CanvasRenderingContext2D | null | undefined;
  /** Whether the marks are those of Firefox. */
  #blank = false;
  /** The empty fonts, and their names by the font of the page that they stand in for. */
  readonly #fonts = new Map<string, FontFace>();
  readonly #families = new Map<string, string>();
  /** The colours behind elements, for one part. */
  #behind = new Map<Element, string>();

  /** `words` gives all respelled words of the page. */
  constructor(doc: Document, words: () => Iterable<HTMLElement>, quietly: (change: () => void) => void, signal: AbortSignal) {
    this.#doc = doc;
    this.#quietly = quietly;
    this.#signal = signal;
    const view = doc.defaultView;
    if (!view) return;
    this.#blank = view.CSS.supports('selector(::-moz-range-thumb)');
    if (!this.#blank && !view.CSS.supports('selector(::search-text)')) return;
    signal.addEventListener('abort', () => this.#fonts.forEach((font) => doc.fonts.delete(font)));
    view.addEventListener('keydown', (e) => {
      if (this.#searching || !isSearchKey(e)) return;
      this.#searching = true;
      if (!this.#blank) this.#addMarks();
      for (const word of words()) this.#waiting.add(word);
      this.#work();
      if (!this.#blank) doc.addEventListener('dblclick', (e) => this.#selectWord(e), { capture: true, signal });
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
      if (part.length === this.#size) break;
      this.#waiting.delete(word);
      // Firefox would put the original beside the word on right-to-left pages.
      if (word.isConnected && !(this.#blank && word.matches(':dir(rtl)'))) part.push(word);
    }
    // First all sizes and then all changes, or else the browser would lay out the page for every word.
    const last = this.#prepared.map(({ word, original, fit }) => widthOf(original, word) / fit.em);
    const fits = part.map((word) => this.#measure(word));
    this.#behind.clear();
    // Not while measuring, as each new font makes the browser lay out the page. Those that are there already stay.
    for (const font of this.#fonts.values()) this.#doc.fonts.add(font);
    this.#prepared.forEach(({ back, fit }, i) => {
      // None if the page hides it at the moment.
      if (last[i] && Math.abs(last[i] - fit.width) > 0.0005) back.style.setProperty('--width', last[i].toFixed(4));
    });
    this.#quietly(() => {
      if (this.#blank) part.forEach((word, i) => this.#fill(word, fits[i]!));
      else this.#prepared = part.map((word, i) => this.#prepare(word, fits[i]!));
    });
    this.#size = this.#waiting.size > 0 ? Math.min(PART.most, this.#size * 2) : PART.first;
    if (this.#waiting.size > 0 || part.length > 0) setTimeout(() => this.#work(), 0);
  }

  #measure(word: HTMLElement): Fit {
    const { font, fontSize, fontStyle, fontWeight, fontFamily, letterSpacing, textShadow } = getComputedStyle(word);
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
    if (this.#blank) {
      const family = this.#familyFor(em * (this.#doc.defaultView?.devicePixelRatio || 1), `${fontStyle} ${fontWeight}`, fontFamily);
      return { gap: width / [...original].length / em - BLANK_WIDTH, width: width / em, em, family, behind: textShadow === 'none' ? this.#colourBehind(word.parentElement!) : undefined };
    }
    const own = lengthOf(original);
    // Signs that combine into one letter count once.
    const gaps = Math.round((lengthOf(original, 100) - own) / 100) || 1;
    return { gap: (width - own) / gaps / em, width: width / em, em };
  }

  /** The first background around an element that lets nothing through. */
  #colourBehind(element: Element): string {
    const known = this.#behind.get(element);
    if (known) return known;
    const { backgroundColor } = getComputedStyle(element);
    const around = element.parentElement ?? (element.getRootNode() as Partial<ShadowRoot>).host;
    const colour = /^rgb\(/.test(backgroundColor) ? backgroundColor : around ? this.#colourBehind(around) : 'Canvas';
    this.#behind.set(element, colour);
    return colour;
  }

  /** An empty font as high as one of the page. By its size on the screen, as Firefox rounds the height to whole pixels there. */
  #familyFor(size: number, style: string, family: string): string {
    const font = `${style} ${size}px ${family}`;
    const known = this.#families.get(font);
    if (known) return known;
    let height: Height = { ascent: 0.9, descent: 0.2 };
    if (this.#pen) {
      this.#pen.font = font;
      const { fontBoundingBoxAscent, fontBoundingBoxDescent } = this.#pen.measureText('');
      height = { ascent: Math.round(fontBoundingBoxAscent) / size, descent: Math.round(fontBoundingBoxDescent) / size };
    }
    const name = familyOf(height);
    this.#families.set(font, name);
    if (!this.#fonts.has(name)) {
      const face = createBlankFont(this.#doc.defaultView!, height);
      this.#fonts.set(name, face);
    }
    return name;
  }

  #addMarks(): void {
    const doc = this.#doc;
    const marks = this.#createSheet(MARKS_CSS);
    doc.adoptedStyleSheets.push(marks);
    this.#signal.addEventListener('abort', () => { doc.adoptedStyleSheets = doc.adoptedStyleSheets.filter((sheet) => sheet !== marks); });
  }

  /**
   * For Firefox, by page.css alone. As it rounds the gaps, the original gets a little wider or
   * narrower than the word. The two end in the same place, or else there would be a slit in the mark.
   */
  #fill(word: HTMLElement, fit: Fit): void {
    word.style.setProperty('--cyren-gap', fit.gap.toFixed(5));
    word.style.setProperty('--cyren-blank', fit.family!);
    word.style.setProperty('--cyren-width', fit.width.toFixed(5));
    if (fit.behind) word.style.setProperty('--cyren-behind', fit.behind);
    word.dataset.findable = 'blank';
  }

  /** For Chrome. */
  #prepare(word: HTMLElement, fit: Fit): Prepared {
    const source = word.firstElementChild as HTMLElement;
    const root = source.attachShadow({ mode: 'closed' });
    this.#sheet ??= this.#createSheet(CSS);
    root.adoptedStyleSheets = [this.#sheet];
    const original = this.#span('original', this.#doc.createElement('slot'));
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

  #createSheet(css: string): CSSStyleSheet {
    const sheet = new this.#doc.defaultView!.CSSStyleSheet();
    sheet.replaceSync(css);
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
