import { type Changes, toPhonemes, withStress } from './convert.ts';
import { americanToBritish } from './en-convert.ts';
import type { Dict } from './sources.ts';
import { type Entry, wiktionary } from './wiktionary.ts';

/** The notations of many authors, brought to the one of Britfone. */
export const CHANGES: Changes = [
  // An r in brackets is only heard before a vowel of the next word. Other sounds in brackets are heard in careful speech.
  [/\([ɹr]\)/g, ''], [/[()\u0361\u200d]/g, ''],
  // Few tie the two halves of "ch", but a dot between them tells that they are apart, as in "nutshell".
  [/t(?=ʃ)/g, 't\u2060'], [/d(?=ʒ)/g, 'd\u2060'],
  // The two are apart in "Warrington", unlike in the languages where a t brings an n to it.
  [/ŋ(?=\.?[td])/g, 'ŋ\u2060'],
  // Newer dictionaries write the vowel of "nurse" as a long schwa, see below.
  [/əː/g, 'ɜː'],
  [/r/g, 'ɹ'], [/ɾ/g, 't'], [/ʍ/g, 'w'], [/[ʉɵ]/g, 'u'], [/ɒː/g, 'ɑː'], [/([mnl])\u0329/g, 'ə$1'], [/ɚ/g, 'əɹ'], [/ɝː?/g, 'ɜːɹ'], [/[ᵻɨ]/g, 'ɪ'],
  [/[iɪj]\u032f/g, 'ɪ'], [/[uʊw]\u032f/g, 'ʊ'], [/[iɪ]j/g, 'iː'], [/[uʊ]w/g, 'uː'], [/(?<=[eɛaɔʌɑ])j/g, 'ɪ'], [/(?<=[əaæo])w/g, 'ʊ'],
  [/[ʌɑæ]ɪ/g, 'aɪ'], [/[æɑ]ʊ/g, 'aʊ'], [/[ɛe]ɪ/g, 'eɪ'], [/[oɔ]ʊ/g, 'oʊ'], [/[ɛe]ː/g, 'ɛə'], [/ɪː/g, 'ɪə'],
  // Only some speakers bring an n closer to the k of the next syllable, as in "include".
  [/ŋ(?=\.?[ˈˌ][kɡg])/g, 'n'],
  [/e(?!ɪ)/g, 'ɛ'], [/a(?![ɪʊ])/g, 'æ'], [/ɐ/g, 'ʌ'], [/ɜ(?!ː)/g, 'ɜː'], [/ɑ(?!ː)/g, 'ɑː'], [/ɔ(?![ːɪ])/g, 'ɔː'], [/o(?!ʊ)/g, 'ɔː'],
];

const BRITISH = /^(?:UK|Received-Pronunciation|British|Southern-England)$/;

/**
 * What many write as two vowels is one in Britfone, as in "museum". English has no long consonants within a word.
 * Older entries end "happy" in the vowel of "hip", and some leave out how long a vowel is or the schwa in "nation" and "prism".
 */
const evened = (phonemes: string): string => phonemes.replaceAll(/([ˈˌ]?)iː? ə(?!ʊ)/g, '$1ɪə')
  .replaceAll(/([^aeiouɑɔɜɒæɪʊ])ː/g, '$1').replace(/ ɪ$/, ' i').replaceAll(/ˈ([iu])(?= |$)/g, 'ˈ$1ː').replaceAll(/oʊ/g, 'əʊ')
  .replace(/(?<= (?:[ʃʒszdtvf]|tʃ|dʒ)) n(?=(?: [zst])*$)/, ' ə n').replace(/(?<= [zð]) m(?=(?: z)?$)/, ' ə m');

/** The first pronunciation of an entry that is for all of these tags. */
function read({ ipa }: Pick<Entry, 'ipa'>, fits: (tags: readonly string[]) => boolean): string | null {
  for (const { text, tags } of ipa) {
    // What is written in square brackets has details that differ from speaker to speaker.
    if (!text.startsWith('/') || !fits(tags)) continue;
    const phonemes = toPhonemes(text, CHANGES);
    // Some write the weak vowel of "blunder" with a long schwa as well, so only a stressed one is sure to be the vowel of "nurse".
    if (text.includes('əː') && phonemes && / ɜː/.test(withStress(phonemes))) continue;
    // Without the stress of a longer word, less is known than by deriving it.
    if (phonemes && withStress(phonemes).includes('ˈ')) return evened(withStress(phonemes));
  }
  return null;
}

/** The British pronunciation of an entry, in the notation of Britfone. */
export const readBritish = (entry: Pick<Entry, 'ipa'>): string | null => read(entry, (tags) => tags.some((tag) => BRITISH.test(tag)))
  // Some write an r that is silent.
  ?.replaceAll(/ ɹ(?! [ˈˌ]?[jaeiouæɑɒɔəɛɜɪʊʌ])/g, '') ?? null;

/** British pronunciations of the English Wiktionary. Those without an accent are said to be the same in all of them, except for what is regular. */
export async function britishWiktionary(wanted: ReadonlySet<string>): Promise<Dict> {
  const [marked, shared]: [Dict, Dict] = [new Map(), new Map()];
  const add = (dict: Dict, word: string, ipa: string | null): void => {
    if (ipa && !dict.get(word)?.includes(ipa)) dict.set(word, [...dict.get(word) ?? [], ipa]);
  };
  const entries = await wiktionary('English', wanted);
  // A name only counts where the same letters are no word.
  for (const names of [false, true]) {
    const known = new Set([...marked.keys(), ...shared.keys()]);
    for (const entry of entries) {
      const word = entry.word.toLowerCase();
      // Those with few letters or more capitals are mostly abbreviations: "aka", "NGO".
      if (word.length <= 3 || /.\p{Lu}/u.test(entry.word)) continue;
      if ((entry.word !== word) !== names || known.has(word) || !wanted.has(word)) continue;
      add(marked, word, readBritish(entry));
      const plain = read(entry, (tags) => tags.length === 0);
      // Whether this is the vowel of "father" or an American one, as in "lot", is not said.
      if (!plain?.includes('ɑː')) add(shared, word, plain && americanToBritish(plain));
    }
  }
  return new Map([...shared, ...marked]);
}

/** The notations of other accents, brought to the one of `en-accents.ts`. */
const COMMON: Changes = [...CHANGES.slice(0, 5), [/[rɾɻ]/g, 'ɹ'], [/ʍ/g, 'w'], [/([mnl])\u0329/g, 'ə$1'], [/[\u0308\u031c-\u0320\u0339]/g, ''], [/ŋ(?=\.?[ˈˌ][kɡg])/g, 'n'], [/n(?=[kɡg](?:\/|$|[^ˈˌ.aeiouæɑɒɔəɛɜɪʊʌɐʉø]))/g, 'ŋ']];
export const ACCENTS = {
  Scotland: [...COMMON, [/[æɑ]/g, 'a'], [/ɒ/g, 'ɔ'], [/([eoaiɔʉuɛ])ː/g, '$1'], [/[ʌə][iɪ]\u032f?|a[ɪie]\u032f?/g, 'ʌ\u2060j'], [/[ʌəa][ʉʊu]\u032f?/g, 'ʌ\u2060w'], [/[uʊ]/g, 'ʉ'], [/ɔ[ɪi]\u032f?/g, 'ɔj'], [/[iɪ](?=\/?$)/g, 'e']],
  'New-Zealand': [...COMMON, [/[æɛe][ɪi]\u032f?/g, 'æ\u2060j'], [/[ɑa][ɪie]\u032f?/g, 'ɑ\u2060j'], [/[ɐəʌa][ʉʊu]\u032f?/g, 'ɐ\u2060w'], [/æ[ʊuoɔ]\u032f?/g, 'æ\u2060w'], [/[oɔ][ɪi]\u032f?/g, 'oj'],
    [/ɐː|ɑː/g, 'aː'], [/[iɪ]ə\u032f?/g, 'ɪə'], [/[ɘɪ](?!ə)/g, 'ə'], [/ɔː/g, 'oː'], [/ɔ/g, 'ɒ'], [/[ɜɵ]ː/g, 'øː'], [/uː/g, 'ʉː'], [/ʌ|a(?!ː)/g, 'ɐ'], [/iː(?=\/?$)/g, 'i']],
  Australia: [...COMMON, [/[æɛe][ɪi]\u032f?/g, 'æ\u2060j'], [/[ɑa][ɪie]\u032f?/g, 'ɑ\u2060j'], [/[ɐəʌ][ʉʊu]\u032f?/g, 'ə\u2060w'], [/æ[ʊuoɔ]\u032f?/g, 'æ\u2060w'], [/[oɔ][ɪi]\u032f?/g, 'oj'],
    [/ɐː|ɑː/g, 'aː'], [/æː/g, 'æ'], [/ɔː/g, 'oː'], [/ɒ/g, 'ɔ'], [/ʌ|a(?!ː)/g, 'ɐ'], [/[iɪ]ə\u032f?/g, 'ɪə'], [/ɛː/g, 'eː'], [/uː/g, 'ʉː'], [/iː(?=\/?$)/g, 'i']],
} satisfies Record<string, Changes>;

/** The pronunciations that Wiktionary has for one of these accents, only of words that have a single one. */
export async function accentWiktionary(wanted: ReadonlySet<string>, accent: keyof typeof ACCENTS): Promise<Dict> {
  const dict: Dict = new Map();
  for (const { word, pos, ipa } of await wiktionary('English', wanted)) {
    // Names and short words are left to the rules, see above.
    if (pos === 'name' || word.length <= 3 || !wanted.has(word)) continue;
    const text = ipa.find(({ text, tags }) => text.startsWith('/') && tags.includes(accent) && !tags.some((tag) => tag.includes('weak form')))?.text.split(' [')[0];
    const phonemes = text && toPhonemes(text, ACCENTS[accent]);
    if (!phonemes || !withStress(phonemes).includes('ˈ')) continue;
    dict.set(word, [...new Set([...dict.get(word) ?? [], withStress(phonemes)])]);
  }
  return new Map([...dict].filter(([, list]) => list.length === 1));
}

const SUFFIXES = ["'s", 's', 'es', 'd', 'ed', 'ing', 'ings', 'er', 'ers', 'ly', 'less', 'ness', 'ful', 'able', 'ment', 'ments', 'y', 'ish'];

/** The words that one may be a form of, as in "bath" for "baths" and "bathing", the longest first. */
const basesOf = (word: string): string[] => SUFFIXES.filter((suffix) => word.length > suffix.length + 2 && word.endsWith(suffix)).flatMap((suffix) => {
  const base = word.slice(0, -suffix.length);
  return [base, `${base}e`, ...(/([^aeiou])\1$/.test(base) ? [base.slice(0, -1)] : [])];
});

/**
 * Reads a form like the word it comes from, where the American one is that word with an ending as well. So "baths" has the
 * long vowel of "bath", which no rule could tell from its American pronunciation.
 */
export function likeItsBase(word: string, american: string, us: Dict, british: (word: string) => readonly string[] | undefined, convert = americanToBritish): string | null {
  for (const base of basesOf(word)) {
    const [ours, theirs] = [us.get(base), british(base)];
    if (ours?.length !== 1 || theirs?.length !== 1 || !american.startsWith(`${ours[0]!} `)) continue;
    // Some words of Britfone lack the main stress, which the American form has.
    if (!theirs[0]!.includes('ˈ')) continue;
    const ending = convert(american.slice(ours[0]!.length + 1));
    // An r that the word itself is silent about is heard before a vowel: "colour", "colouring".
    const link = ours[0]!.endsWith(' ɹ') && !theirs[0]!.endsWith(' ɹ') && /^[əɪi]/.test(ending) ? ' ɹ' : '';
    // An r alone is silent.
    return `${theirs[0]!}${link} ${ending}`.trimEnd();
  }
  return null;
}
