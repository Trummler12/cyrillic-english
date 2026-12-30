/** How many words are prepared at once. */
const PART = 400;
/** The original gets as small as it takes to fit in the place of the respelling, but not smaller than this. */
const SMALLEST = 0.5;

const CSS = `
.respelling, .letters {
  font-size: var(--cyren-em);
  line-height: 0;
  color: transparent;
  text-shadow: none;
  white-space: nowrap;
}
.respelling {
  /* The mark has to cover the word, whose own colour may be too light for it. */
  position: relative;
}
.original {
  display: ruby-text;
  margin: -1em 0;
  font-size: var(--cyren-em);
  line-height: 0;
}
.letters {
  font-size: calc(1em * var(--scale));
  letter-spacing: calc(var(--cyren-em) * var(--gap));
  /* From above the word down to its line. Moved by its position it would make the line higher. */
  vertical-align: calc(var(--cyren-em) * -0.8);
}
/* Takes back the width of the text before it. */
.back { line-height: 0; }
/* Not more than that, or else buttons and columns would get too narrow. */
.respelling + .back { margin-left: calc(var(--cyren-em) * var(--width) * -1); }
.letters + .back { margin-left: calc(var(--cyren-em) * -99); }
::selection { background: transparent; color: transparent; }
`;

/** Leaves nothing but the original. */
const NATIVE_CSS = '.respelling { display: none; }';

/** Sizes for a font size of 1. */
interface Fit {
  /** Of the respelling. */
  width: number;
  /** Of the letters of the original. */
  scale: number;
  /** Between the letters of the original. */
  gap: number;
}

/**
 * Lets the search of Chrome find both spellings of a word and mark it where it stands.
 *
 * Chrome does not search pseudo-elements, and marks the original at its own size, which is none.
 * So both spellings stand once more in the place of the word, without colour and without taking
 * space. Chrome paints what it finds in black on its mark, and so shows what was searched for.
 * The original is a ruby annotation of the respelling, as Chrome searches the two separately:
 * neither gets in the way of a search for several words. The respelling is in a closed shadow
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
    const fits = part.map((word) => this.#measure(word));
    this.#quietly(() => part.forEach((word, i) => this.#prepare(word, fits[i]!)));
    if (this.#waiting.size > 0) setTimeout(() => this.#work(), 0);
  }

  #measure(word: HTMLElement): Fit {
    const { font, fontSize, letterSpacing } = getComputedStyle(word);
    const em = parseFloat(fontSize) || 1;
    this.#pen ??= this.#doc.createElement('canvas').getContext('2d');
    const pen = this.#pen;
    if (pen) pen.font = font;
    const widthOf = (text: string, spacing = 0): number => {
      if (!pen) return 0;
      pen.letterSpacing = `${spacing}px`;
      return pen.measureText(text).width;
    };
    const shown = [...word.getClientRects()].reduce((sum, { width }) => sum + width, 0);
    // The page may hide the word at the moment, or a full stop may have moved closer to its last letter.
    const width = Math.max(shown, widthOf(word.dataset.cyren!, parseFloat(letterSpacing) || 0));
    const original = word.textContent;
    const own = widthOf(original);
    const scale = own ? Math.min(1, Math.max(SMALLEST, width / own)) : 1;
    // Signs that combine into one letter count once.
    const gaps = Math.round((widthOf(original, 100) - own) / 100) || 1;
    return { width: width / em, scale, gap: Math.max(0, width - own * scale) / gaps / em };
  }

  #prepare(word: HTMLElement, fit: Fit): void {
    const source = word.firstElementChild as HTMLElement;
    const root = source.attachShadow({ mode: 'closed' });
    this.#sheet ??= this.#createSheet();
    root.adoptedStyleSheets = [this.#sheet];
    const respelling = this.#span('respelling', word.dataset.cyren!);
    respelling.setAttribute('aria-hidden', 'true');
    const back = this.#span('back');
    back.style.setProperty('--width', fit.width.toFixed(4));
    const letters = this.#span('letters', this.#doc.createElement('slot'));
    letters.style.setProperty('--scale', fit.scale.toFixed(3));
    letters.style.setProperty('--gap', fit.gap.toFixed(3));
    // Not an "rt": screen readers would leave it out of the names of links and buttons.
    root.append(respelling, back, this.#span('original', letters, this.#span('back')));
    source.dataset.findable = '';
  }

  #span(name: string, ...content: (string | Node)[]): HTMLElement {
    const span = this.#doc.createElement('span');
    span.className = name;
    span.append(...content);
    return span;
  }

  #createSheet(): CSSStyleSheet {
    const sheet = new this.#doc.defaultView!.CSSStyleSheet();
    sheet.replaceSync(CSS);
    return sheet;
  }
}

/** Ctrl+F, Ctrl+G and F3, on a Mac with the command key. */
function isSearchKey({ key, ctrlKey, metaKey }: KeyboardEvent): boolean {
  return key === 'F3' || ((ctrlKey || metaKey) && /^[fg]$/i.test(key));
}
