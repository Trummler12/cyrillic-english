import { browser } from 'wxt/browser';
import { defineContentScript } from 'wxt/utils/define-content-script';
import '../src/dom/page.css';
import styles from '../src/dom/page.css?inline';
import { closestAcross } from '../src/dom/trees.ts';
import { PART_NAMES, scopeOf } from '../src/dom/parts.ts';
import { Respeller } from '../src/dom/respeller.ts';
import { Tooltip } from '../src/dom/tooltip.ts';
import { BONUSES, PACKS } from '../src/engine/packs/index.ts';
import { createRareTransliterator } from '../src/engine/rarity.ts';
import { createSpeller, type Speller, spellInFirst } from '../src/engine/transliterate.ts';
import { known, LANGUAGES, matchOf, SCRIPTS, type ScriptVariant } from '../src/shared/catalog.ts';
import { DEFAULT_RARE } from '../src/shared/config.ts';
import { exclusionOf } from '../src/shared/exclusions.ts';
import type { AddressRequest, LookupRequest, PageAddressRequest, PageChange, Pronunciations } from '../src/shared/messages.ts';
import { loadSettings, onSettingsChanged } from '../src/shared/settings.ts';

/** Longest wait, in milliseconds, for a page that never finishes loading. */
const LOAD_LIMIT = 2000;
/** Moving the slider by keyboard changes the setting many times in a row. */
const SETTINGS_QUIET = 100;
/** Width and height, in CSS pixels, below which a frame holds nothing to read. */
const SMALLEST_FRAME = 10;

const IN_FRAME = window !== window.top;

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

/**
 * Many frames only serve adverts or tracking and are never seen. An observer without
 * a root compares with the window of the whole tab, even from within a frame.
 */
function frameSeen(): Promise<void> {
  return new Promise((resolve) => {
    let inView = false;
    const check = (): void => {
      if (!inView || innerWidth < SMALLEST_FRAME || innerHeight < SMALLEST_FRAME) return;
      observer.disconnect();
      removeEventListener('resize', check);
      resolve();
    };
    const observer = new IntersectionObserver((entries) => {
      inView = entries.at(-1)!.isIntersecting;
      check();
    });
    observer.observe(document.documentElement);
    addEventListener('resize', check);
  });
}

export default defineContentScript({
  matches: ['http://*/*', 'https://*/*'],
  allFrames: true,
  // Frames without an address of their own, such as those with "srcdoc", belong to the page that made them.
  matchAboutBlank: true,
  matchOriginAsFallback: true,
  runAt: 'document_idle',
  async main(ctx) {
    // Kept, because each one remembers how sounds compare, whatever the sliders say.
    const spellers = new Map<ScriptVariant, Speller>();
    let respeller: Respeller | null = null;
    let tooltip: Tooltip | null = null;
    let shown = '';
    let latest = 0;
    let wasExcluded = false;

    function spellerFor(variant: ScriptVariant): Speller {
      let speller = spellers.get(variant);
      if (!speller) spellers.set(variant, (speller = createSpeller(PACKS[variant])));
      return speller;
    }

    function clear(): ReadonlyMap<Node, number> | undefined {
      const waiting = respeller?.stop();
      tooltip?.destroy();
      respeller = tooltip = null;
      return waiting;
    }

    /** The address of the tab, and for a frame its own one too: a site can be left out because it copes badly, wherever it is shown. */
    async function addresses(): Promise<string[]> {
      if (!IN_FRAME) return [location.href];
      const page: string | null = await browser.runtime.sendMessage({ type: 'page-address' } satisfies PageAddressRequest).catch(() => null);
      return page ? [page, location.href] : [location.href];
    }

    async function refresh(): Promise<void> {
      const turn = ++latest;
      const { enabled, languages, scripts, matches, showIpa, parts, excluded } = await loadSettings();
      const excludedHere = (await addresses()).some((address) => exclusionOf(excluded, new URL(address)));
      if (turn !== latest) return;
      if (!IN_FRAME && excludedHere !== wasExcluded) {
        wasExcluded = excludedHere;
        void browser.runtime.sendMessage({ type: 'page-changed' } satisfies PageChange).catch(() => {});
      }
      if (tooltip) tooltip.showIpa = showIpa;

      // Most changes, such as leaving out another site, leave this page as it is.
      // English is the only language on offer so far, so the first one that is on decides.
      const language = known(languages, LANGUAGES).find(({ on }) => on);
      const wantedScripts = language
        ? known(scripts, SCRIPTS).filter(({ on }) => on).map(({ id, variant, rare = DEFAULT_RARE }) => (
            { id, variant, rare, minMatch: matchOf(matches, language.variant, variant) }))
        : [];
      const scope = scopeOf(parts);
      // Only frames of the same site can see what they are in.
      const holder = window.frameElement?.parentNode;
      const leftOut = holder ? closestAcross(holder, `${scope.skipped}, ${scope.kept}`) !== null : false;
      const active = enabled && !leftOut && language && wantedScripts.length > 0 && !excludedHere;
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
        spell: spellInFirst(wantedScripts.map(({ id, variant, rare, minMatch }) => ({
          id,
          minMatch,
          transliterate: createRareTransliterator(spellerFor(variant), {
            bonuses: BONUSES[`${language.variant}/${variant}`], strength: rare, minMatch,
          }),
        }))),
        scope,
        styles,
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

    let started = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refreshSoon = (): void => {
      clearTimeout(timer);
      timer = setTimeout(() => void refresh(), SETTINGS_QUIET);
    };

    browser.runtime.onMessage.addListener((message: AddressRequest | PageChange, _sender, sendResponse) => {
      if (IN_FRAME && started && message?.type === 'page-changed') refreshSoon();
      if (!IN_FRAME && message?.type === 'address') sendResponse(location.href);
    });
    ctx.onInvalidated(() => void clear());
    if (IN_FRAME) await frameSeen();
    await pageSettled();
    started = true;
    onSettingsChanged(refreshSoon);
    // Many sites change the address without loading a new page.
    if ('navigation' in window) window.navigation.addEventListener('currententrychange', refreshSoon, { signal: ctx.signal });
    else ctx.addEventListener(window, 'wxt:locationchange', refreshSoon);
    await refresh();
  },
});
