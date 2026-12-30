// Runs the page layer without the extension around it.
import { DEFAULT_PARTS, type Parts, scopeOf } from '../../src/dom/parts.ts';
import { Respeller } from '../../src/dom/respeller.ts';
import { Tooltip } from '../../src/dom/tooltip.ts';
import { cyrillicRussian } from '../../src/engine/packs/cyrillic-russian.ts';
import { createTransliterator, spellInFirst } from '../../src/engine/transliterate.ts';
import type { Tint } from '../../src/shared/catalog.ts';
import { lookUp, parseDictionary } from '../../src/lang/dictionary.ts';
import { RULES } from '../../src/lang/rules.ts';

declare global {
  interface Window {
    startRespeller: (tsv: string, styles: string) => Promise<void>;
    /** Starts after a stop, as if on a new page. */
    startAgain: () => Promise<void>;
    /** Changes the settings of the running extension. */
    chooseParts: (parts: Partial<Parts>) => Promise<void>;
    chooseTint: (tint: Tint) => void;
    chooseMatch: (minMatch: number) => Promise<void>;
    respeller: Respeller;
    /** Milliseconds that each dictionary lookup takes. */
    lookupDelay?: number;
    lookupsRunning: number;
    /** How many of the next lookups fail. */
    lookupFailures?: number;
  }
}

window.startRespeller = async (tsv, styles) => {
  const dictionary = parseDictionary(tsv);
  new Tooltip(document, true);
  const spellFrom = (minMatch: number) => {
    const spell = spellInFirst([{ id: 'cyrillic', transliterate: createTransliterator(cyrillicRussian), minMatch }]);
    return (_language: string, ipa: string) => spell(ipa);
  };
  const start = (parts: Partial<Parts>, waiting?: ReadonlyMap<Node, number>) => {
    window.respeller = new Respeller(document, {
      styles,
      findable: !navigator.userAgent.includes('Firefox'),
      scope: scopeOf({ ...DEFAULT_PARTS, ...parts }),
      languages: ['en'],
      spell: spellFrom(80),
      lookup: async (_language, words) => {
        window.lookupsRunning = (window.lookupsRunning ?? 0) + 1;
        if (window.lookupDelay) await new Promise((resolve) => setTimeout(resolve, window.lookupDelay));
        window.lookupsRunning--;
        if (window.lookupFailures) {
          window.lookupFailures--;
          throw new Error('No answer');
        }
        return Object.fromEntries(words.flatMap((w) => { const p = lookUp(dictionary, w, RULES.en); return p ? [[w, p]] : []; }));
      },
    });
    return window.respeller.start(waiting);
  };
  window.chooseParts = (parts) => {
    const waiting = window.respeller.stop();
    return start(parts, waiting);
  };
  window.chooseTint = (tint) => window.respeller.setTints(new Map([['cyrillic', tint]]));
  window.chooseMatch = (minMatch) => window.respeller.setSpell(spellFrom(minMatch));
  window.startAgain = () => start({});
  await start({});
};
