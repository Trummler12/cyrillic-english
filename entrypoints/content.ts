import { browser } from 'wxt/browser';
import { defineContentScript } from 'wxt/utils/define-content-script';
import '../src/dom/page.css';
import { PART_NAMES, scopeOf } from '../src/dom/parts.ts';
import { Respeller } from '../src/dom/respeller.ts';
import { Tooltip } from '../src/dom/tooltip.ts';
import { cyrillicRussian } from '../src/engine/packs/cyrillic-russian.ts';
import { createTransliterator } from '../src/engine/transliterate.ts';
import { exclusionOf } from '../src/shared/exclusions.ts';
import type { AddressRequest, LookupRequest, Pronunciations } from '../src/shared/messages.ts';
import { loadSettings, onSettingsChanged } from '../src/shared/settings.ts';

/** Longest wait, in milliseconds, for a page that never finishes loading. */
const LOAD_LIMIT = 2000;
/** Moving the slider by keyboard changes the setting many times in a row. */
const SETTINGS_QUIET = 100;

/**
 * Frameworks that take over HTML from the server compare it with their own first
 * render and throw it away if it differs, so they should get to run first.
 */
async function pageSettled(): Promise<void> {
  if (document.readyState !== 'complete') {
    await new Promise<void>((resolve) => {
      addEventListener('load', () => resolve(), { once: true });
      setTimeout(resolve, LOAD_LIMIT);
    });
  }
  await new Promise<void>((resolve) => requestIdleCallback(() => resolve(), { timeout: 500 }));
}

export default defineContentScript({
  matches: ['http://*/*', 'https://*/*'],
  runAt: 'document_idle',
  async main(ctx) {
    const transliterate = createTransliterator(cyrillicRussian);
    let respeller: Respeller | null = null;
    let tooltip: Tooltip | null = null;
    let shown = '';
    let latest = 0;

    function clear(): ReadonlyMap<Node, number> | undefined {
      const waiting = respeller?.stop();
      tooltip?.destroy();
      respeller = tooltip = null;
      return waiting;
    }

    async function refresh(): Promise<void> {
      const turn = ++latest;
      const { enabled, dialect, minMatch, showIpa, parts, excluded } = await loadSettings();
      if (turn !== latest) return;
      if (tooltip) tooltip.showIpa = showIpa;

      // Most changes, such as leaving out another site, leave this page as it is.
      const active = enabled && !exclusionOf(excluded, new URL(location.href));
      const wanted = active ? [dialect, minMatch, ...PART_NAMES.filter((part) => parts[part])].join(' ') : '';
      if (wanted === shown) return;
      shown = wanted;
      const waiting = clear();
      if (!active) return;

      tooltip = new Tooltip(document, showIpa);
      respeller = new Respeller(document, {
        transliterate,
        minMatch: minMatch / 100,
        scope: scopeOf(parts),
        lookup: async (words) => {
          // After an update this script is cut off, and the new one only runs in reloaded tabs.
          if (ctx.isInvalid) {
            clear();
            throw new Error('The extension was updated');
          }
          const found: Pronunciations | null = await browser.runtime.sendMessage({
            type: 'lookup', dialect, words,
          } satisfies LookupRequest);
          if (!found) throw new Error('The dictionary did not load');
          return found;
        },
      });
      await respeller.start(waiting);
    }

    browser.runtime.onMessage.addListener((message: AddressRequest, _sender, sendResponse) => {
      if (message?.type === 'address') sendResponse(location.href);
    });
    ctx.onInvalidated(() => void clear());
    await pageSettled();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refreshSoon = (): void => {
      clearTimeout(timer);
      timer = setTimeout(() => void refresh(), SETTINGS_QUIET);
    };
    onSettingsChanged(refreshSoon);
    // Many sites change the address without loading a new page. The event comes just before the change.
    ctx.addEventListener(window, 'wxt:locationchange', refreshSoon);
    await refresh();
  },
});
