import { browser } from 'wxt/browser';
import { defineContentScript } from 'wxt/utils/define-content-script';
import '../src/dom/page.css';
import { PART_NAMES, scopeOf } from '../src/dom/parts.ts';
import { Respeller } from '../src/dom/respeller.ts';
import { Tooltip } from '../src/dom/tooltip.ts';
import { BONUSES, PACKS } from '../src/engine/packs/index.ts';
import { createRareTransliterator, spellInFirst, type Transliterator } from '../src/engine/transliterate.ts';
import { type Dialect, known, LANGUAGES, matchOf, SCRIPTS, type ScriptVariant } from '../src/shared/catalog.ts';
import { DEFAULT_RARE } from '../src/shared/config.ts';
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
    // Kept, because each one remembers the words it has spelled.
    const transliterators = new Map<string, Transliterator>();
    let respeller: Respeller | null = null;
    let tooltip: Tooltip | null = null;
    let shown = '';
    let latest = 0;

    function transliteratorFor(dialect: Dialect, variant: ScriptVariant, minMatch: number, strength: number): Transliterator {
      const key = [dialect, variant, minMatch, strength].join();
      let transliterator = transliterators.get(key);
      if (!transliterator) {
        transliterator = createRareTransliterator(PACKS[variant], { bonuses: BONUSES[`${dialect}/${variant}`], strength, minMatch });
        transliterators.set(key, transliterator);
      }
      return transliterator;
    }

    function clear(): ReadonlyMap<Node, number> | undefined {
      const waiting = respeller?.stop();
      tooltip?.destroy();
      respeller = tooltip = null;
      return waiting;
    }

    async function refresh(): Promise<void> {
      const turn = ++latest;
      const { enabled, languages, scripts, matches, showIpa, parts, excluded } = await loadSettings();
      if (turn !== latest) return;
      if (tooltip) tooltip.showIpa = showIpa;

      // Most changes, such as leaving out another site, leave this page as it is.
      // English is the only language on offer so far, so the first one that is on decides.
      const language = known(languages, LANGUAGES).find(({ on }) => on);
      const wantedScripts = language
        ? known(scripts, SCRIPTS).filter(({ on }) => on).map(({ id, variant, rare = DEFAULT_RARE }) => (
            { id, variant, rare, minMatch: matchOf(matches, language.variant, variant) }))
        : [];
      const active = enabled && language && wantedScripts.length > 0 && !exclusionOf(excluded, new URL(location.href));
      const wanted = active
        ? JSON.stringify([language.variant, wantedScripts, PART_NAMES.filter((part) => parts[part])])
        : '';
      const tints = new Map(scripts.flatMap(({ id, tint }) => (tint ? [[id, tint]] : [])));
      if (wanted === shown) {
        respeller?.setTints(tints);
        return;
      }
      shown = wanted;
      const waiting = clear();
      if (!active) return;

      tooltip = new Tooltip(document, showIpa);
      respeller = new Respeller(document, {
        spell: spellInFirst(wantedScripts.map(({ id, variant, rare, minMatch }) => (
          { id, minMatch, transliterate: transliteratorFor(language.variant, variant, minMatch, rare) }))),
        scope: scopeOf(parts),
        lookup: async (words) => {
          // After an update this script is cut off, and the new one only runs in reloaded tabs.
          if (ctx.isInvalid) {
            clear();
            throw new Error('The extension was updated');
          }
          const found: Pronunciations | null = await browser.runtime.sendMessage({
            type: 'lookup', dialect: language.variant, words,
          } satisfies LookupRequest);
          if (!found) throw new Error('The dictionary did not load');
          return found;
        },
      });
      respeller.setTints(tints);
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
    // Many sites change the address without loading a new page.
    if ('navigation' in window) window.navigation.addEventListener('currententrychange', refreshSoon, { signal: ctx.signal });
    else ctx.addEventListener(window, 'wxt:locationchange', refreshSoon);
    await refresh();
  },
});
