/** How long, in milliseconds, a slider has to rest to count as set. */
const REST = 300;

/**
 * Runs when a slider has been set. The browser only tells so on release, which never happens if
 * the popup closes while the slider is still held, for example with the pointer outside of it.
 */
export function onSet(input: HTMLInputElement, run: () => void): void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const done = (): void => {
    if (timer === undefined) return;
    clearTimeout(timer);
    timer = undefined;
    removeEventListener('pagehide', done, { capture: true });
    run();
  };
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(done, REST);
    // Early, so that whoever writes the settings when the page goes away knows of this one.
    addEventListener('pagehide', done, { capture: true });
  });
  input.addEventListener('change', done);
}
