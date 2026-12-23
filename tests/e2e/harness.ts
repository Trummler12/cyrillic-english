// Runs the page layer without the extension around it.
import { Respeller } from '../../src/dom/respeller.ts';
import { Tooltip } from '../../src/dom/tooltip.ts';
import { cyrillicRussian } from '../../src/engine/packs/cyrillic-russian.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';
import { lookUp, parseDictionary } from '../../src/lang/dictionary.ts';

declare global {
  interface Window {
    startRespeller: (tsv: string) => Promise<void>;
    respeller: Respeller;
    /** Milliseconds that each dictionary lookup takes. */
    lookupDelay?: number;
    lookupsRunning: number;
    /** How many of the next lookups fail. */
    lookupFailures?: number;
  }
}

window.startRespeller = async (tsv) => {
  const dictionary = parseDictionary(tsv);
  new Tooltip(document, true);
  window.respeller = new Respeller(document, {
    transliterate: createTransliterator(cyrillicRussian),
    minMatch: 0.8,
    lookup: async (words) => {
      window.lookupsRunning = (window.lookupsRunning ?? 0) + 1;
      if (window.lookupDelay) await new Promise((resolve) => setTimeout(resolve, window.lookupDelay));
      window.lookupsRunning--;
      if (window.lookupFailures) {
        window.lookupFailures--;
        throw new Error('No answer');
      }
      return Object.fromEntries(words.flatMap((w) => { const p = lookUp(dictionary, w); return p ? [[w, p]] : []; }));
    },
  });
  await window.respeller.start();
};
