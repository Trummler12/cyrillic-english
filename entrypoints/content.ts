import { browser } from 'wxt/browser';
import { defineContentScript } from 'wxt/utils/define-content-script';
import '../src/dom/page.css';
import styles from '../src/dom/page.css?inline';
import { closestAcross } from '../src/dom/trees.ts';
import { PART_NAMES, scopeOf } from '../src/dom/parts.ts';
import { noteLanguage, Respeller } from '../src/dom/respeller.ts';
import { Tooltip } from '../src/dom/tooltip.ts';
import { createLetterStore } from '../src/engine/letters.ts';
import { createRareTransliterator } from '../src/engine/rarity.ts';
import { type Spelling, spellInFirst } from '../src/engine/transliterate.ts';
import { type Dialect, isPaired, known, type Language, LANGUAGES, matchOf, SCRIPTS } from '../src/shared/catalog.ts';
import { DEFAULT_RARE } from '../src/shared/config.ts';
import { exclusionOf } from '../src/shared/exclusions.ts';
import type { AddressRequest, FrameBubble, LettersRequest, LookupRequest, PageAddressRequest, PageChange, Pronunciations } from '../src/shared/messages.ts';
import { loadSettings, onSettingsChanged } from '../src/shared/settings.ts';

/** Longest wait, in milliseconds, for a page that never finishes loading. */
const LOAD_LIMIT = 2000;
/** Moving the slider by keyboard changes the setting many times in a row. */
const SETTINGS_QUIET = 100;
/** Until the scripts are asked for again, in milliseconds, if the background did not answer. */
const RETRY_AFTER = 2000;
/** Width and height, in CSS pixels, below which a frame holds nothing to read. */
const SMALLEST_FRAME = 10;

const IN_FRAME = window !== window.top;

/** The elements that hold this frame and those around it, as far as they are of the same site. */
function framesAround(): Element[] {
  const frames: Element[] = [];
  for (let w: Window = window; w.frameElement; w = w.parent) frames.push(w.frameElement);
  return frames;
}

/** "document.open()" replaces everything in a document and drops the listeners, but not observers of the document. */
function onNewRoot(run: () => void): void {
  let root = document.documentElement;
  new MutationObserver(() => {
    if (!document.documentElement || document.documentElement === root) return;
    root = document.documentElement;
    run();
  }).observe(document, { childList: true });
}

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
    let seen = false;
    const check = (): void => {
      if (!inView || innerWidth < SMALLEST_FRAME || innerHeight < SMALLEST_FRAME) return;
      seen = true;
      observer.disconnect();
      removeEventListener('resize', check);
      resolve();
    };
    const observer = new IntersectionObserver((entries) => {
      inView = entries.at(-1)!.isIntersecting;
      check();
    });
    const watch = (): void => {
      observer.disconnect();
      observer.observe(document.documentElement);
      addEventListener('resize', check);
    };
    watch();
    onNewRoot(() => {
      if (!seen) watch();
    });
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
    noteLanguage(document);
    const lettersOf = createLetterStore((variant, dialect) => browser.runtime.sendMessage({ type: 'letters', variant, dialect } satisfies LettersRequest));
    let respeller: Respeller | null = null;
    let tooltip: Tooltip | null = null;
    let shown = '';
    /** The part of it that takes a new respeller to change. */
    let base = '';
    let latest = 0;
    let wasExcluded = false;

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
      // A frame without an address of its own belongs to the site that made it.
      const own = /^https?:$/.test(location.protocol) ? location.href : origin;
      return [page, own].filter((address) => address !== null && address !== 'null') as string[];
    }

    async function refresh(): Promise<void> {
      // After an update, this script is cut off from the settings.
      if (ctx.isInvalid) return;
      const turn = ++latest;
      const { enabled, languages, scripts, matches, pairs, showIpa, parts, excluded } = await loadSettings();
      const excludedHere = (await addresses()).some((address) => exclusionOf(excluded, new URL(address)));
      if (turn !== latest) return;
      if (!IN_FRAME && excludedHere !== wasExcluded) {
        wasExcluded = excludedHere;
        void browser.runtime.sendMessage({ type: 'page-changed' } satisfies PageChange).catch(() => {});
      }
      if (tooltip) tooltip.showIpa = showIpa;

      // Most changes, such as leaving out another site, leave this page as it is.
      const dialects = new Map(known(languages, LANGUAGES).filter(({ on }) => on).map(({ id, variant }) => [id as Language, variant]));
      const wantedScripts = known(scripts, SCRIPTS).filter(({ on }) => on).map(({ id, variant, rare = DEFAULT_RARE }) => (
        { id, variant, rare, // None where the language is not respelled in this script.
          minMatches: [...dialects].map(([language, dialect]) => (isPaired(pairs, language, id) ? matchOf(matches, dialect, variant) : null)) }));
      const scope = scopeOf(parts);
      const leftOut = framesAround().some((frame) => frame.matches('[translate="no"], .notranslate')
        || closestAcross(frame.parentNode!, `${scope.skipped}, ${scope.kept}`) !== null);
      const active = enabled && !leftOut && wantedScripts.some(({ minMatches }) => minMatches.some((min) => min !== null)) && !excludedHere;
      const wantedBase = active ? JSON.stringify([[...dialects], PART_NAMES.filter((part) => parts[part])]) : '';
      const wanted = active ? wantedBase + JSON.stringify(wantedScripts) : '';
      const tints = new Map(scripts.flatMap(({ id, tint }) => (tint ? [[id, tint]] : [])));
      if (wanted === shown) {
        respeller?.setTints(tints);
        return;
      }
      const loaded = active && await Promise.all([...dialects].map(async ([language, dialect], i) => [language, spellInFirst(
        (await Promise.all(wantedScripts.map(async ({ id, variant, rare, minMatches }) => {
          const minMatch = minMatches[i];
          if (minMatch == null) return [];
          const { speller, bonuses } = await lettersOf(variant, dialect);
          return [{ id, minMatch, transliterate: createRareTransliterator(speller, { bonuses, strength: rare, minMatch }) }];
        }))).flat(),
      )] as const)).catch((error: unknown) => {
        if (!ctx.isInvalid) console.warn('Cyrillic English: a script did not load', error);
        return null;
      });
      // Noted down only now, as another change may have come in and taken over.
      if (turn !== latest) return;
      if (loaded === null) {
        if (!ctx.isInvalid) refreshSoon(RETRY_AFTER);
        return;
      }
      shown = wanted;
      const sameBase = wantedBase === base;
      base = wantedBase;
      const spellIn = loaded && new Map(loaded);
      const spell = spellIn && ((language: Language, ipa: string): Spelling | null => spellIn.get(language)!(ipa));
      // Sliders change the spelling several times in a row, and the page should not jump back to its own spelling each time.
      if (spell && respeller && sameBase) {
        respeller.setTints(tints);
        await respeller.setSpell(spell);
        return;
      }
      const waiting = clear();
      if (!spell) return;

      tooltip = new Tooltip(document, showIpa, () => {
        if (IN_FRAME) void browser.runtime.sendMessage({ type: 'frame-bubble' } satisfies FrameBubble).catch(() => {});
      });
      respeller = new Respeller(document, {
        languages: [...dialects.keys()],
        spell,
        scope,
        styles,
        lookup: async (language, words) => {
          // After an update this script is cut off, and the new one only runs in reloaded tabs.
          if (ctx.isInvalid) {
            clear();
            throw new Error('The extension was updated');
          }
          const found: Pronunciations | null = await browser.runtime.sendMessage({
            type: 'lookup', dialect: dialects.get(language)!, words,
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
    const refreshSoon = (wait = SETTINGS_QUIET): void => {
      clearTimeout(timer);
      timer = setTimeout(() => void refresh(), wait);
    };

    browser.runtime.onMessage.addListener((message: AddressRequest | PageChange | FrameBubble, _sender, sendResponse) => {
      if (IN_FRAME && started && message?.type === 'page-changed') refreshSoon();
      if (message?.type === 'frame-bubble') tooltip?.hide();
      if (!IN_FRAME && message?.type === 'address') sendResponse(location.href);
    });
    ctx.onInvalidated(() => void clear());
    if (IN_FRAME) await frameSeen();
    await pageSettled();
    started = true;
    // Every open tab hears of a change at the same time, so those out of sight wait until they are looked at.
    const onVisible = (): void => {
      if (!document.hidden) refreshSoon();
    };
    // Firefox does not tell a page that is kept for the back button of changes.
    const onReturn = ({ persisted }: PageTransitionEvent): void => {
      if (persisted) refreshSoon();
    };
    const listen = (): void => {
      document.addEventListener('visibilitychange', onVisible, { signal: ctx.signal });
      window.addEventListener('pageshow', onReturn, { signal: ctx.signal });
    };
    listen();
    onNewRoot(() => {
      shown = base = '';
      // They went away with the old content.
      listen();
      refreshSoon();
    });
    onSettingsChanged(onVisible);
    // Many sites change the address without loading a new page.
    if ('navigation' in window) window.navigation.addEventListener('currententrychange', () => refreshSoon(), { signal: ctx.signal });
    else ctx.addEventListener(window, 'wxt:locationchange', () => refreshSoon());
    await refresh();
  },
});
