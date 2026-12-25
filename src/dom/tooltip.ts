import { formatIpa } from '../engine/phonemes.ts';
import { isShadowRoot } from './trees.ts';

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

/** The elements in which the text under the pointer can be. */
function around(target: Element): Element[] {
  if (target instanceof HTMLSlotElement) return target.assignedElements({ flatten: true });
  // Text directly in a shadow root is shown by its host.
  return [...target.children, ...(target.shadowRoot?.children ?? [])];
}

/** Speech bubble with the original word above the hovered respelling. */
export class Tooltip {
  showIpa: boolean;
  readonly #doc: Document;
  readonly #host: HTMLElement;
  readonly #box: HTMLElement;
  readonly #word: HTMLElement;
  readonly #ipa: HTMLElement;
  readonly #abort = new AbortController();
  readonly #onAppear: () => void;
  #current: HTMLElement | null = null;
  #pointer: { target: EventTarget | undefined; x: number; y: number } | null = null;
  /** Hides the bubble when the page takes the word away under a resting pointer. */
  readonly #watcher = new MutationObserver(() => {
    if (!this.#current?.isConnected) this.hide();
  });

  /** `onAppear` runs when a bubble comes up where there was none. */
  constructor(doc: Document, showIpa: boolean, onAppear: () => void = () => {}) {
    this.#onAppear = onAppear;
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
    doc.addEventListener('mousemove', (e) => this.#onMove(e), { signal, passive: true });
    doc.addEventListener('scroll', () => this.hide(), { signal, passive: true, capture: true });
    doc.documentElement.addEventListener('mouseleave', () => this.hide(), { signal });
    // The pointer has not left the page then, but it does not move here any more.
    doc.addEventListener('mouseover', (e) => {
      if (e.composedPath()[0] instanceof HTMLIFrameElement) this.hide();
    }, { signal, passive: true });
  }

  destroy(): void {
    this.hide();
    this.#abort.abort();
  }

  #onMove(event: MouseEvent): void {
    if (!this.#pointer) requestAnimationFrame(() => this.#update());
    // Outside a shadow root the event only names its host, and only as long as it lasts.
    this.#pointer = { target: event.composedPath()[0], x: event.clientX, y: event.clientY };
  }

  #update(): void {
    const pointer = this.#pointer;
    this.#pointer = null;
    if (!pointer || this.#abort.signal.aborted) return;
    const word = pointer.target instanceof Element ? this.#wordAt(pointer.target, pointer.x, pointer.y) : null;
    if (word === this.#current) return;
    if (word) this.#show(word);
    else this.hide();
  }

  /** Words take no pointer events, so the one under the pointer is found by its place. */
  #wordAt(target: Element, x: number, y: number): HTMLElement | null {
    const hit = (element: Element): boolean =>
      [...element.getClientRects()].some((r) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom);
    // The pointer mostly moves within one word.
    const nearby = around(target);
    if (this.#current && nearby.includes(this.#current.parentElement!) && hit(this.#current)) return this.#current;
    for (const container of nearby) {
      if (container.tagName !== 'CYREN-T' || !hit(container)) continue;
      for (const word of container.children) if (hit(word)) return word as HTMLElement;
    }
    return null;
  }

  #show(word: HTMLElement): void {
    if (!this.#current) this.#onAppear();
    this.#current = word;
    this.#word.textContent = word.textContent;
    this.#ipa.textContent = this.showIpa && word.dataset.ipa ? formatIpa(word.dataset.ipa) : '';
    if (!this.#host.isConnected) this.#doc.documentElement.append(this.#host);
    // Changes inside a shadow root are only reported there, and it can lie in another one.
    for (let tree: Node = word.getRootNode(); ; tree = tree.host.getRootNode()) {
      this.#watcher.observe(tree, { childList: true, subtree: true });
      if (!isShadowRoot(tree)) break;
    }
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

  hide(): void {
    // A move that is still waiting belongs to the time before.
    this.#pointer = null;
    this.#watcher.disconnect();
    this.#current = null;
    this.#host.remove();
  }
}
