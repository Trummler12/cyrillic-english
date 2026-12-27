import { browser } from 'wxt/browser';
import { matchesOf, parseSample, type Sample } from '../../src/engine/coverage.ts';
import { packFor } from '../../src/engine/packs/index.ts';
import type { ScriptPack } from '../../src/engine/script-pack.ts';
import { cached, createSpeller, createTransliterator, type Speller, type Worth } from '../../src/engine/transliterate.ts';
import { EXAMPLE_WORDS } from '../../src/lang/examples.ts';
import type { Dialect, LanguageChoice, ScriptChoice, ScriptVariant } from '../../src/shared/catalog.ts';
import type { LookupRequest, Pronunciations } from '../../src/shared/messages.ts';
import type { Estimate } from '../../src/ui/match-settings.ts';

const samples = new Map<Dialect, Promise<Sample>>();
const estimates = new Map<string, Promise<Estimate>>();
/** Words handled in one go. */
const ESTIMATE_STEP = 50;
function sampleOf(dialect: Dialect): Promise<Sample> {
  let sample = samples.get(dialect);
  if (!sample) samples.set(dialect, (sample = fetch(`/sample/${dialect}.tsv`).then((res) => res.text()).then(parseSample)));
  return sample;
}
/** How well each word of the sample matches in a script. */
export function estimate({ variant: dialect }: LanguageChoice, { variant }: ScriptChoice): Promise<Estimate> {
  const key = `${dialect}/${variant}`;
  let result = estimates.get(key);
  if (!result) {
    result = sampleOf(dialect).then(async ({ weights, ipa }) => {
      const transliterate = createTransliterator(packFor(variant, dialect));
      const matches: number[] = [];
      while (matches.length < ipa.length) {
        matches.push(...matchesOf({ ipa: ipa.slice(matches.length, matches.length + ESTIMATE_STEP) }, transliterate));
        // Going through all words at once would freeze the popup.
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
      return { weights, matches };
    });
    estimates.set(key, result);
  }
  return result;
}

const spellers = new Map<ScriptPack, Speller>();
export function spellerOf(variant: ScriptVariant, dialect: Dialect): Speller {
  const pack = packFor(variant, dialect);
  let speller = spellers.get(pack);
  if (!speller) {
    const create = createSpeller(pack);
    // The examples need the same few spellings again whenever a slider moves.
    const kept = cached((_key, worth: Worth) => cached(create(worth)));
    speller = (worth = {}) => kept(JSON.stringify(worth), worth);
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
