import { fromWiktionary, type Recipe } from './from-wiktionary.ts';
import { assimilated, reader, stressedAt } from './spelling.ts';
import type { Dictionaries } from './sources.ts';

const letters = reader([
  [/љ/, 'ʎ'], [/њ/, 'ɲ'], [/ќ/, 'c'], [/ѓ/, 'ɟ'], [/џ/, 'dʒ'], [/ѕ/, 'dz'], [/ж/, 'ʒ'], [/ч/, 'tʃ'], [/ш/, 'ʃ'], [/ц/, 'ts'], [/ј/, 'j'], [/н(?=[кг])/, 'ŋ'],
  ...Object.entries({ а: 'a', б: 'b', в: 'v', г: 'ɡ', д: 'd', е: 'e', ѐ: 'e', è: 'e', з: 'z', и: 'i', ѝ: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x' })
    .map(([letter, sound]) => [new RegExp(letter), sound] as const),
]);

/** What makes a syllable: a vowel, or an "р" without one next to it, as in "срце". */
const SYLLABLE = /[аеиоуѐѝè]|(?<![аеиоуѐѝè])р(?![аеиоуѐѝè])/g;

/** Every letter has one sound. The stress is on the third syllable from the end, except in words from other languages. */
function read(form: string): string | null {
  const phonemes = letters(form);
  if (!phonemes) return null;
  const all = [...form.matchAll(SYLLABLE)].map(([one]) => one);
  const at = Math.max(0, all.length - 3);
  const sounds = assimilated(phonemes, { weak: 'v' });
  // A stress on an "р" has no vowel to stand on.
  return all[at] === 'р' ? sounds : stressedAt(sounds, all.slice(0, at).filter((one) => one !== 'р').length);
}

const recipe: Recipe = {
  language: 'Macedonian', code: 'mk', letters: /^[а-ик-шѓѕјљњќџѐѝè]+$/,
  dialects: { 'mk-mk': (tags) => (tags.length === 0 ? 0.5 : null) },
  changes: [[/ɫ/g, 'l'], [/ɾ/g, 'r'], [/ɱ/g, 'm'], [/ʋ/g, 'v'], [/ɔ/g, 'o'], [/ɛ/g, 'e'], [/ˈ(?=[^aeiou]*r\u0329)/g, ''], [/\u0329/g, '']],
  // Some entries have a j between two vowels that is not written: "радио".
  finish: (phonemes, word) => (word.includes('ј') ? phonemes : phonemes.replaceAll('j ', '')),
  read,
  derive: (word) => (word.length > 3 && /[аеиоу]/.test(word) ? [word] : []),
  readsNames: true,
  // Mostly written with the "è" of another alphabet, since keyboards lack the right one.
  // The long a that "да" can have is for emphasis.
  usual: { да: 'd ˈa', сè: 's ˈe', сѐ: 's ˈe', нè: 'n ˈe', нѐ: 'n ˈe', ѝ: 'i', крцкање: 'k r ts k a ɲ e' },
};

/** Where speakers are not agreed on the stress, as in "капут", the rules decide. */
export const macedonian = async (): Promise<Dictionaries> => {
  const all = await fromWiktionary(recipe);
  for (const dict of Object.values(all)) {
    for (const [word, list] of dict) if (new Set(list.map((one) => one.replaceAll('ˈ', ''))).size === 1 && list.length > 1) dict.set(word, [read(word) ?? list[0]!]);
    // The only vowel of a word gets the stress by itself, but in "срце" the "р" has it.
    for (const [word, list] of dict) if (read(word)?.includes('ˈ') === false) dict.set(word, list.map((one) => (one.split(' ').filter((sound) => /[aeiou]/.test(sound)).length === 1 ? one.replaceAll('ˈ', '') : one)));
  }
  return all;
};
