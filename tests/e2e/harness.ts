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
  }
}

window.startRespeller = async (tsv) => {
  const dictionary = parseDictionary(tsv);
  new Tooltip(document, true);
  window.respeller = new Respeller(document.body, {
    transliterate: createTransliterator(cyrillicRussian),
    minMatch: 0.8,
    lookup: async (words) =>
      Object.fromEntries(words.flatMap((w) => { const p = lookUp(dictionary, w); return p ? [[w, p]] : []; })),
  });
  await window.respeller.start();
};
