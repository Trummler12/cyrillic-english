const VOWELS = new Set([
  'iː', 'i', 'ɪ', 'ɛ', 'æ', 'ɑː', 'ɒ', 'ɔː', 'ʊ', 'uː', 'u', 'ʌ', 'ə', 'ɜː',
  'eɪ', 'aɪ', 'ɔɪ', 'aʊ', 'oʊ', 'əʊ', 'ɪə', 'ɛə', 'ʊə',
  // German only. Long vowels without stress are short, but keep their sound.
  'aː', 'a', 'eː', 'e', 'ɛː', 'oː', 'o', 'ɔ', 'yː', 'y', 'ʏ', 'øː', 'ø', 'œ', 'ɐ', 'ɘ',
]);
const CONSONANTS = new Set([
  'p', 'b', 't', 'd', 'k', 'ɡ', 'f', 'v', 'θ', 'ð', 's', 'z', 'ʃ', 'ʒ', 'h',
  'tʃ', 'dʒ', 'm', 'n', 'ŋ', 'l', 'ɹ', 'j', 'w',
  // German only.
  'ʁ', 'x', 'ç', 'ts', 'pf',
]);

export function stripStress(phoneme: string): string {
  return phoneme.replace(/^[ˈˌ]/, '');
}

export function isVowel(phoneme: string): boolean {
  return VOWELS.has(stripStress(phoneme));
}

export function isPhoneme(phoneme: string): boolean {
  return isVowel(phoneme) || CONSONANTS.has(phoneme);
}

/** Splits a dictionary pronunciation such as "l ˈɛ d" into its phonemes. */
export function parseIpa(ipa: string): string[] {
  return ipa.split(' ');
}

/** Joins phonemes for display. The mark stays on the vowel, as no syllable data exists. */
export function formatIpa(ipa: string): string {
  // German dictionaries write its weak e as ə, although it is not the English sound.
  return `/${ipa.replaceAll(' ', '').replaceAll('ɘ', 'ə')}/`;
}
