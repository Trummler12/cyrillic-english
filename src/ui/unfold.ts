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
