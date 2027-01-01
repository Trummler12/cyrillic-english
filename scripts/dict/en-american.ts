import { isVowel, stripStress } from '../../src/engine/phonemes.ts';
import { soundsOf } from '../../src/lang/en/homographs.ts';
import { type Changes, toPhonemes, withStress } from './convert.ts';
import { CHANGES, readBritish } from './en-wiktionary.ts';
import type { Dict } from './sources.ts';
import { type Entry, wiktionary } from './wiktionary.ts';

const AMERICAN = /^(?:US|General-American|North-America)$/;
/** An r in brackets is one that Americans say. */
const RHOTIC: Changes = [[/\(([ɹr])\)/g, '$1'], [/ɒ/g, 'ɑː'], ...CHANGES];

/** All that CMUdict has. Others are of a foreign language, as in "Ternopil". */
const SOUNDS = new Set('ɑː æ ʌ ɔː aʊ aɪ ɛ eɪ ɪ iː i oʊ ɔɪ ʊ uː ə ɜː b tʃ d ð f ɡ h dʒ k l m n ŋ p ɹ s ʃ t θ v w j z ʒ'.split(' '));

/** Brings the notation of an entry to the one of CMUdict. */
const evened = (phonemes: string): string => phonemes
  .replaceAll(/([^aeiouɑɔɜɒæɪʊ])ː/g, '$1').replaceAll('əʊ', 'oʊ').replaceAll('ɑː ː', 'ɑː')
  .replaceAll(/([ɪɛʊ])ə(?= ɹ)/g, '$1').replaceAll(/([ˈˌ]?)([ɪʊ])ə/g, '$1$2 ə').replaceAll(/ɛə/g, 'ɛ')
  .replaceAll(/(?<=^| )iː/g, 'i').replaceAll(/(?<=^| )ɜː/g, 'ə').replaceAll(/(?<=^| )ʌ/g, 'ə').replaceAll(/(?<=^| )u(?= |$)/g, 'uː').replaceAll(/([ˈˌ][iu])(?= |$)/g, '$1ː').replace(/ ɪ$/, ' i')
  .replace(/(?<= (?:[ʃʒszdtvf]|tʃ|dʒ)) n(?=(?: [zst])*$)/, ' ə n').replace(/(?<= [zð]) m(?=(?: z)?$)/, ' ə m')
  // Some write the vowel of "bird" or "cut" with the sign of the weak one.
  .replaceAll(/([ˈˌ])ə(?= ɹ)/g, '$1ɜː').replaceAll(/([ˈˌ])ə/g, '$1ʌ');

/** The American pronunciation of an entry, or else one that is said to be for all accents. */
export function readAmerican({ word, ipa }: Pick<Entry, 'word' | 'ipa'>): string | null {
  const of = (fits: (tags: readonly string[]) => boolean): string | null => {
    for (const { text, tags } of ipa) {
      if (!text.startsWith('/') || !fits(tags)) continue;
      const phonemes = toPhonemes(text, RHOTIC);
      const found = phonemes && evened(withStress(phonemes));
      if (found?.includes('ˈ') && found.split(' ').every((one) => SOUNDS.has(stripStress(one)))) return found;
    }
    return null;
  };
  const own = of((tags) => tags.some((tag) => AMERICAN.test(tag)));
  if (own) return own;
  const shared = of((tags) => tags.length === 0);
  // Some leave the accent out of a British one, which lacks an r.
  return shared && (shared.match(/ɹ/g)?.length ?? 0) >= (word.toLowerCase().match(/r+/g)?.length ?? 0) ? shared : null;
}

/** What tells one word from another in any accent. Vowels before an r, and those of "lot" and "thought", merge for many Americans. */
const KINDS: Readonly<Record<string, string>> = {
  ɑː: 'a', ɔː: 'a', ɒ: 'a', æ: 'æ', ʌ: 'ʌ', ə: 'ʌ', ɜː: 'ʌ', ɪ: 'i', i: 'i', iː: 'i', ɪə: 'i', ɛ: 'ɛ', ɛə: 'ɛ', oʊ: 'o', əʊ: 'o', uː: 'u', u: 'u', ʊ: 'u', ʊə: 'u',
};
/** Names from other languages have either of the first two, as in "Milan", and "what" either of the others. */
const FATHER: readonly RegExp[] = [/^(?:æ|a)$/, /^(?:ʌ|a)$/];
const MERGED: readonly RegExp[] = [...FATHER, /^(?:æ|ɛ|eɪ)$/, /^(?:ʌ|u|a|o)$/, /^(?:i|ʌ|ɛ)$/];

interface Outline {
  consonants: string;
  /** Each vowel with the main stress, by its place from the beginning and from the end. Compounds can have two. */
  stressed: readonly { places: readonly [number, number]; vowel: string; beforeR: boolean }[];
}

function outline(ipa: string): Outline {
  const phonemes = ipa.split(' ');
  const vowels = phonemes.filter(isVowel);
  return {
    // Glides, a stop between a nasal and an s or in "ng", and whether an s or an r changes what is next to it differ from speaker to speaker.
    consonants: phonemes.filter((one) => !isVowel(one) && !/^[jwhɹ]$/.test(one)).join(' ').replaceAll('z', 's').replaceAll('ŋ ɡ', 'ŋ').replaceAll('ŋ k θ', 'ŋ θ').replaceAll('tʃ ɹ', 't ɹ').replaceAll('m p s', 'm s').replaceAll('ŋ', 'n').replaceAll(/n [td] (?=[sʃz])/g, 'n ').replaceAll('n tʃ', 'n ʃ').replaceAll('t j', 'tʃ').replaceAll(/(\S+) (?=\1(?: |$))/g, ''),
    stressed: vowels.flatMap((own, place) => (own.startsWith('ˈ') ? [{ places: [place, vowels.length - place] as const, vowel: KINDS[stripStress(own)] ?? stripStress(own), beforeR: phonemes[phonemes.indexOf(own) + 1] === 'ɹ' }] : [])),
  };
}

/** Whether two pronunciations are the same word but for details in which speakers of one country differ as well. */
export function alike(one: string, other: string): boolean {
  const [a, b] = [outline(one), outline(other)];
  const coloured = /[ŋɡ]/.test(one);
  return a.consonants === b.consonants && a.stressed.some((mine) => b.stressed.some((yours) => (mine.places[0] === yours.places[0] || mine.places[1] === yours.places[1])
    && (mine.vowel === yours.vowel || (mine.beforeR || yours.beforeR || coloured ? MERGED : FATHER).some((all) => all.test(mine.vowel) && all.test(yours.vowel)))));
}

/** A slip of CMUdict, and names that it lacks. */
export interface Found {
  slips: Dict;
  names: Dict;
}

/**
 * CMUdict has names as someone read them who did not know them, such as "Lesotho" with the sound of "thin", and slips in words.
 * It is only overruled by two others that agree: Wiktionary's American pronunciation and a British one, which is that of
 * Britfone where it has the word.
 */
export async function amended(us: Dict, native: Dict): Promise<Found> {
  const entries = await wiktionary('English', new Set(us.keys()));
  const byWord = new Map<string, Entry[]>();
  for (const entry of entries) {
    const word = entry.word.toLowerCase();
    if (word.length > 3 && /^[a-z]+$/.test(word) && !/.\p{Lu}/u.test(entry.word)) byWord.set(word, [...byWord.get(word) ?? [], entry]);
  }
  const found: Found = { slips: new Map(), names: new Map() };
  for (const [word, own] of byWord) {
    const american = [...new Set(own.flatMap((entry) => readAmerican(entry) ?? []))];
    if (american.length === 0) continue;
    const ours = us.get(word);
    if (!ours) {
      // A name that is also a word is unclear, and one that the entries read in several ways as well.
      if (own.every((entry) => entry.pos === 'name') && american.every((one) => alike(one, american[0]!))) found.names.set(word, [american[0]!]);
      continue;
    }
    // Which reading of these is meant is told by what differs between those of CMUdict.
    if (soundsOf(word).length > 0) continue;
    const british = native.get(word) ?? own.flatMap((entry) => readBritish(entry) ?? []);
    const better = american.filter((one) => british.some((other) => alike(one, other)));
    if (better.length === 0 || ours.some((one) => [...american, ...british].some((other) => alike(one, other)))) continue;
    found.slips.set(word, [better[0]!]);
  }
  return found;
}

const ENDINGS = ['s', 'es', "'s", 'd', 'ed', 'ing'];

/** Puts the forms of a word right that have the same slip, as in "cyclones" and "Ghana's". */
export function correctForms(us: Dict, before: Dict): void {
  for (const [word, old] of before) {
    const now = us.get(word)?.[0];
    if (!now || us.get(word) === old) continue;
    const stems = word.endsWith('e') ? [word, word.slice(0, -1)] : [word];
    for (const form of new Set(stems.flatMap((stem) => ENDINGS.map((ending) => stem + ending)))) {
      const list = us.get(form);
      // One that was corrected itself stays as it is.
      if (!list || list !== before.get(form)) continue;
      us.set(form, [...new Set(list.map((ipa) => {
        const begins = old.find((one) => stripped(ipa).startsWith(`${stripped(one)} `));
        if (!begins) return ipa;
        const rest = ipa.split(' ').slice(begins.split(' ').length);
        // The slip can be that the last sound was missing, as in "pirouette".
        return [now, ...(now.endsWith(` ${rest[0]}`) ? rest.slice(1) : rest)].join(' ');
      }))]);
    }
  }
}

const stripped = (ipa: string): string => ipa.replaceAll(/[ˈˌ]/g, '');
