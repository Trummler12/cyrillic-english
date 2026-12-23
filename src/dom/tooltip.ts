import { formatIpa } from '../engine/phonemes.ts';

// Sized in em from a fixed base: rem would follow the page's own root font size.
const CSS = `
:host {
  all: initial;
  position: fixed;
  inset: auto;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  overflow: visible;
  pointer-events: none;
  font: 16px/1.3 system-ui, sans-serif;
}
.box {
  position: relative;
  padding: 0.4em 0.75em;
  border-radius: 0.6em;
  background: #1f2430;
  color: #fff;
  box-shadow: 0 0.15em 0.8em rgb(0 0 0 / 35%);
  text-align: center;
  white-space: nowrap;
}
.box::after {
  content: '';
  position: absolute;
  left: var(--arrow, 50%);
  bottom: -0.3em;
  width: 0.7em;
  height: 0.7em;
  margin-left: -0.35em;
  background: inherit;
  transform: rotate(45deg);
}
.below::after { bottom: auto; top: -0.3em; }
.ipa { font-size: 0.8em; opacity: 0.75; }
.ipa:empty { display: none; }
`;

const GAP = 9;
const EDGE = 6;

/** Speech bubble with the original word above the hovered respelling. */
export class Tooltip {
  showIpa: boolean;
  readonly #doc: Document;
  readonly #host: HTMLElement;
  readonly #box: HTMLElement;
  readonly #word: HTMLElement;
  readonly #ipa: HTMLElement;
  readonly #abort = new AbortController();
  #current: Element | null = null;

  constructor(doc: Document, showIpa: boolean) {
    this.#doc = doc;
    this.showIpa = showIpa;
    this.#host = doc.createElement('cyren-tip');
    // Screen readers already get the original word from the text itself.
    this.#host.setAttribute('aria-hidden', 'true');
    // The top layer keeps the bubble above dialogs, whatever their z-index.
    this.#host.setAttribute('popover', 'manual');
    const shadow = this.#host.attachShadow({ mode: 'open' });
    const style = doc.createElement('style');
    style.textContent = CSS;
    this.#box = doc.createElement('div');
    this.#box.className = 'box';
    this.#word = doc.createElement('div');
    this.#ipa = doc.createElement('div');
    this.#ipa.className = 'ipa';
    this.#box.append(this.#word, this.#ipa);
    shadow.append(style, this.#box);

    const signal = this.#abort.signal;
    doc.addEventListener('mouseover', (e) => this.#onHover(e.target), { signal, passive: true });
    doc.addEventListener('scroll', () => this.#hide(), { signal, passive: true, capture: true });
    doc.documentElement.addEventListener('mouseleave', () => this.#hide(), { signal });
  }

  destroy(): void {
    this.#hide();
    this.#abort.abort();
  }

  #onHover(target: EventTarget | null): void {
    const word = target instanceof Element ? target.closest<HTMLElement>('cyren-w') : null;
    if (word === this.#current) return;
    if (word) this.#show(word);
    else this.#hide();
  }

  #show(word: HTMLElement): void {
    this.#current = word;
    this.#word.textContent = word.textContent;
    this.#ipa.textContent = this.showIpa && word.dataset.ipa ? formatIpa(word.dataset.ipa) : '';
    if (!this.#host.isConnected) this.#doc.documentElement.append(this.#host);
    if (!this.#host.matches(':popover-open')) this.#host.showPopover();

    const at = word.getBoundingClientRect();
    const size = this.#box.getBoundingClientRect();
    const middle = at.left + at.width / 2;
    const maxLeft = this.#doc.documentElement.clientWidth - size.width - EDGE;
    const left = Math.max(EDGE, Math.min(middle - size.width / 2, maxLeft));
    const below = at.top - size.height - GAP < 0;
    this.#box.classList.toggle('below', below);
    this.#box.style.setProperty('--arrow', `${middle - left}px`);
    this.#host.style.left = `${left}px`;
    this.#host.style.top = `${below ? at.bottom + GAP : at.top - size.height - GAP}px`;
  }

  #hide(): void {
    this.#current = null;
    this.#host.remove();
  }
}
