import { isPhoneme } from '../../src/engine/phonemes.ts';

// Wiktionary writes some sounds in several ways, or finer than any script could show.
const SIMPLER: readonly (readonly [RegExp, string])[] = [
  // Glottal stops, and marks for syllables, linking and very short sounds.
  [/[ʔ.‿⁀|‖ˑʰ\u0306]/g, ''],
  // Voiced sounds that lose their voice next to others are still the same to a speaker.
  [/[\u0325\u030A]/g, ''],
  [/[rʀɾ]/g, 'ʁ'],
  [/ɱ/g, 'm'],
  [/ɫ/g, 'l'],
  // Nasal vowels of French words, as most speakers say them.
  [/[ɑa]\u0303ː?/g, 'aŋ'], [/[ɔo]\u0303ː?/g, 'ɔŋ'], [/ɛ\u0303ː?/g, 'ɛŋ'], [/œ\u0303ː?/g, 'œŋ'],
  // Syllables without a vowel have a weak one in careful speech.
  [/m\u0329/g, 'əm'], [/l\u0329/g, 'əl'], [/[nŋ][\u0329\u030D]/g, 'ən'],
  [/ɔ[ɪʏ]\u032F/g, 'ɔɪ'], [/a[ɪi]\u032F/g, 'aɪ'], [/a[ʊu]\u032F/g, 'aʊ'], [/[ɛe][ɪi]\u032F/g, 'eɪ'], [/[ɔo]ʊ\u032F/g, 'oʊ'],
  [/[iɪyʏ]\u032F/g, 'j'], [/[uʊo]\u032F/g, 'w'], [/ɐ\u032F/g, 'ɐ'],
  [/\u0361/g, ''],
  // Written ə, but closer to an e than the English one; loanwords in all scripts have an e for it.
  [/ə/g, 'ɘ'],
];

const PHONEME = /[ˈˌ]?(?:aɪ|aʊ|ɔɪ|eɪ|oʊ|ts|tʃ|dʒ|pf|.ː?)/gu;

/**
 * Turns "/ˈfaːɐ̯ˌʁaːt/" into "f ˈaː ɐ ʁ ˌaː t": sounds apart, with the stress on the vowel and not before
 * the syllable. Gives null for sounds that German does not have.
 */
export function wiktionaryToIpa(source: string): string | null {
  let text = source.normalize('NFD').replace(/^\/|\/$/g, '');
  // It was taken apart above, but is a sound of its own.
  text = text.replaceAll('c\u0327', 'ç');
  for (const [from, to] of SIMPLER) text = text.replace(from, to);
  let stress = '';
  const phonemes: string[] = [];
  for (const [found] of text.matchAll(PHONEME)) {
    const mark = /^[ˈˌ]/.exec(found)?.[0] ?? '';
    const sound = found.slice(mark.length);
    if (mark) stress = mark;
    if (!isPhoneme(sound)) return null;
    // The mark stands before the consonants of its syllable.
    if (stress && isVowelLetter(sound)) {
      phonemes.push(stress + sound);
      stress = '';
    } else phonemes.push(sound);
  }
  return phonemes.length > 0 ? phonemes.join(' ') : null;
}

const isVowelLetter = (sound: string): boolean => /^[aeiouyøœɐɑɒɘɛɔɪʊʏʌæɜ]/.test(sound);
