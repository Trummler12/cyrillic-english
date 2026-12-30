const VOWELS = new Set([
  'iː', 'i', 'ɪ', 'ɛ', 'æ', 'ɑː', 'ɒ', 'ɔː', 'ʊ', 'uː', 'u', 'ʌ', 'ə', 'ɜː',
  'eɪ', 'aɪ', 'ɔɪ', 'aʊ', 'oʊ', 'əʊ', 'ɪə', 'ɛə', 'ʊə',
  // German only. Long vowels without stress are short, but keep their sound.
  'aː', 'a', 'eː', 'e', 'ɛː', 'oː', 'o', 'ɔ', 'yː', 'y', 'ʏ', 'øː', 'ø', 'œ', 'ɐ', 'ɘ',
  // Other languages.
  'ɑ', 'ɨ', 'ɨː', 'ʉ', 'ʉː', 'ʉ̞', 'ɵ', 'ɵː', 'ɤ', 'ɯ', 'ɯː', 'æː', 'œː', 'ɒː', 'aj', 'ej', 'ɛj', 'oj', 'ɔj', 'uj', 'aw', 'ew', 'ɛw', 'iw', 'ow', 'ɔw',
  // Through the nose, also as the first part of a diphthong.
  'ɑ̃', 'ɛ̃', 'ɔ̃', 'œ̃', 'ɐ̃', 'ẽ', 'ĩ', 'õ', 'ũ', 'ɐ̃w̃', 'ɐ̃j̃', 'ẽj̃', 'õj̃', 'ũj̃',
].map((sound) => sound.normalize('NFD')));
const CONSONANTS = new Set([
  'p', 'b', 't', 'd', 'k', 'ɡ', 'f', 'v', 'θ', 'ð', 's', 'z', 'ʃ', 'ʒ', 'h',
  'tʃ', 'dʒ', 'm', 'n', 'ŋ', 'l', 'ɹ', 'j', 'w',
  // German only.
  'ʁ', 'x', 'ç', 'ts', 'pf',
  // Other languages. A "ʲ" marks a soft consonant.
  'r', 'ɾ', 'dz', 'ʂ', 'ʐ', 'ɕ', 'ʑ', 'tʂ', 'dʐ', 'tɕ', 'dʑ', 'ɲ', 'ʎ', 'c', 'ɟ', 'ɣ', 'ɦ', 'ɥ', 'r̝',
  'pʲ', 'bʲ', 'tʲ', 'dʲ', 'kʲ', 'ɡʲ', 'fʲ', 'vʲ', 'sʲ', 'zʲ', 'xʲ', 'mʲ', 'nʲ', 'lʲ', 'rʲ', 'tsʲ',
]);

export function stripStress(phoneme: string): string {
  return phoneme.replace(/^[ˈˌ]/, '');
}

export function isVowel(phoneme: string): boolean {
  return VOWELS.has(withoutWritten(stripStress(phoneme)).normalize('NFD'));
}

export function isPhoneme(phoneme: string): boolean {
  // Any consonant can be held longer.
  return isVowel(phoneme) || CONSONANTS.has(phoneme.replace('ː', ''));
}

/** Takes off the written letters that dictionaries add to weak vowels, as in "ə/e". */
export const withoutWritten = (ipa: string): string => ipa.replace(/\/[a-z]/g, '');

/** Splits a dictionary pronunciation such as "l ˈɛ d" into its phonemes. Those of weak vowels keep their written letters. */
export function parseIpa(ipa: string): string[] {
  return ipa.split(' ');
}

/** Joins phonemes for display, and several pronunciations, which "|" divides. The mark stays on the vowel, as no syllable data exists. */
export function formatIpa(ipa: string): string {
  // German dictionaries write its weak e as ə, although it is not the English sound.
  return withoutWritten(ipa).split('|').map((one) => `/${one.replaceAll(' ', '').replaceAll('ɘ', 'ə')}/`).join(' ');
}
