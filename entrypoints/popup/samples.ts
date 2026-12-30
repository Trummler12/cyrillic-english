import { browser } from 'wxt/browser';
import { parseSample } from '../../src/engine/coverage.ts';
import { matchesIn, parseLevels } from '../../src/engine/levels.ts';
import { packFor } from '../../src/engine/packs/index.ts';
import type { ScriptPack } from '../../src/engine/script-pack.ts';
import { cached, createSpeller, type Speller, type Worth } from '../../src/engine/transliterate.ts';
import { EXAMPLE_WORDS } from '../../src/lang/examples.ts';
import type { Dialect, LanguageChoice, ScriptChoice, ScriptVariant } from '../../src/shared/catalog.ts';
import type { LookupRequest, Pronunciations } from '../../src/shared/messages.ts';
import type { Estimate } from '../../src/ui/match-settings.ts';

const read = (path: string): Promise<string> => fetch(path).then((res) => res.text());
const weights = cached((dialect) => read(`/sample/${dialect}.tsv`).then((tsv) => parseSample(tsv).weights));
const levels = cached((variant) => read(`/sample/levels/${variant}.tsv`).then(parseLevels));
const estimates = cached(async (_key, dialect: Dialect, variant: ScriptVariant): Promise<Estimate> => {
  const [all, own] = await Promise.all([weights(dialect), levels(variant)]);
  return { weights: all, matches: matchesIn(own.get(dialect) ?? '') };
});
/** How well each word of the sample matches in a script. */
export const estimate = ({ variant: dialect }: LanguageChoice, { variant }: ScriptChoice): Promise<Estimate> =>
  estimates(`${dialect}/${variant}`, dialect, variant);

const spellers = new Map<ScriptPack, Speller>();
export function spellerOf(variant: ScriptVariant, dialect: Dialect): Speller {
  const pack = packFor(variant, dialect);
  let speller = spellers.get(pack);
  if (!speller) {
    const create = createSpeller(pack);
    // The examples need the same few spellings again whenever a slider moves.
    const kept = cached((_key, worth: Worth) => cached(create(worth)));
    speller = Object.assign((worth: Worth = {}) => kept(JSON.stringify(worth), worth), { ...create });
    spellers.set(pack, speller);
  }
  return speller;
}

const exampleWords = new Map<Dialect, Promise<{ word: string; ipa: string }[]>>();
export function exampleWordsOf({ id, variant: dialect }: LanguageChoice): Promise<{ word: string; ipa: string }[]> {
  let result = exampleWords.get(dialect);
  if (!result) {
    const words = EXAMPLE_WORDS[id] ?? [];
    result = browser.runtime.sendMessage({ type: 'lookup', dialect, words: [...words] } satisfies LookupRequest)
      .then((found: Pronunciations | null) => words.flatMap((word) => (found?.[word] ? [{ word, ipa: found[word][0]! }] : [])));
    exampleWords.set(dialect, result);
  }
  return result;
}
