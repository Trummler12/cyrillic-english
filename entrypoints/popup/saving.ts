import { saveSettings } from '../../src/shared/settings.ts';
import { byId, translate } from '../../src/ui/dom.ts';

let unsaved: Parameters<typeof saveSettings>[0] = {};

/** Shows whether the last change was stored. Without that, the popup would look as if it had been. */
export async function report<T>(saving: Promise<T>, message = translate('unsavedList')): Promise<T | undefined> {
  try {
    const result = await saving;
    // Another change may still wait to be stored.
    if (Object.keys(unsaved).length === 0) byId('unsaved').textContent = '';
    return result;
  } catch (error) {
    console.warn('Cyrillic English: saving failed', error);
    byId('unsaved').textContent = message;
    return undefined;
  }
}

/** What could not be stored goes along with the next change. */
export function save(changes: typeof unsaved): void {
  const all = (unsaved = { ...unsaved, ...changes });
  void report(saveSettings(all).then(() => {
    if (unsaved === all) unsaved = {};
  }, (error) => {
    // A later change may have taken this one along already.
    if (Object.keys(unsaved).length > 0) throw error;
  }), translate('unsaved'));
}

/**
 * Runs at once, and then at most once a second: the browser refuses more than
 * 120 synced writes a minute.
 */
export function limited(run: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let waiting = false;
  const next = (): void => {
    clearTimeout(timer);
    timer = undefined;
    if (!waiting) return;
    waiting = false;
    run();
    timer = setTimeout(next, 1000);
  };
  addEventListener('pagehide', next);
  return () => {
    waiting = true;
    if (timer === undefined) next();
  };
}
