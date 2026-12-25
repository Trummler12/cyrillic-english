/** Lets a button show and hide an element that stands further down. */
export function unfold(button: HTMLButtonElement, target: HTMLElement, onOpen?: () => void): (open: boolean) => void {
  const set = (open: boolean): void => {
    target.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    if (open) onOpen?.();
  };
  button.type = 'button';
  button.addEventListener('click', () => set(Boolean(target.hidden)));
  set(false);
  return set;
}

/** Space left around what is scrolled to, in pixels; keeps the focus ring visible. */
const MARGIN = 6;

/** How long, in milliseconds, a popup may take to grow after something was opened. */
const GROWING = 500;
let latest: { button: HTMLElement; opened: HTMLElement; from: number } | null = null;

/**
 * Scrolls down until the end of what a button opened is visible, but never so far
 * that the button itself leaves the view or gets behind the title row.
 */
export function reveal(button: HTMLElement, opened: HTMLElement): void {
  if (latest?.button !== button) {
    const own = (latest = { button, opened, from: scrollY });
    setTimeout(() => {
      if (latest === own) latest = null;
    }, GROWING);
  }
  scrollToEnd(button, opened);
}

function scrollToEnd(button: HTMLElement, opened: HTMLElement): void {
  const top = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
  const missing = opened.getBoundingClientRect().bottom + MARGIN - innerHeight;
  const room = button.getBoundingClientRect().top - MARGIN - top;
  const distance = Math.min(missing, room);
  if (distance > 0) scrollBy(0, distance);
}

// The popup at the toolbar only grows after its content did, and then less scrolling is needed.
addEventListener('resize', () => {
  if (!latest) return;
  scrollTo(0, latest.from);
  scrollToEnd(latest.button, latest.opened);
});
