import { isPhoneme, isVowel } from '../../src/engine/phonemes.ts';

/** What a language writes differently, applied in this order to the IPA of Wiktionary. */
export type Changes = readonly (readonly [RegExp, string])[];

const GENERAL: Changes = [
  [/^[/[]|[/\]]$/g, ''], [/[.‿|()\u0361\u035c\u200d]/g, ''], [/g/g, 'ɡ'], [/c\u0327/g, 'ç'],
  // Parts of a diphthong and long sounds.
  [/[iɪ]\u032f/g, 'j'], [/[uʊ]\u032f/g, 'w'], [/y\u032f/g, 'ɥ'], [/\u02d1/g, ''],
  // Details that no script could show: where exactly the tongue is, breath, and tones. The one below an r is the Czech ř.
  // A small w is among them as well: a language that has it in words such as "aqua" makes it a full one in its own changes.
  [/(?<!r)\u031d/g, ''], [/[\u031e\u031f\u0320\u0318\u0319\u031c\u0339\u0308\u032a\u033a\u033b\u0325\u030a\u032c\u0329\u030d\u0324\u0330\u0334\u032f\u033d\u031a\u030b\u0301\u0304\u0300\u030f\u030c\u0302\u02b0\u02b7\u02e0\u02e4\u207f\u02bc\u02de\u203f˥˦˧˨˩↗↘ʔ]/g, ''],
  [/ɱ/g, 'm'], [/ɫ/g, 'l'], [/ʀ|ʁ|ʁ̞/g, 'ʁ'], [/χ/g, 'x'], [/ʝ/g, 'j'], [/ʋ|β/g, 'v'], [/ŋ(?=[td])/g, 'n'],
];

/** Two of the same are one long consonant, and a stop before an affricate is its longer beginning. */
const LONG: Changes = [[/(?<=^| )(?![aeiouyɑɒæɐɛɔøœəɘɪʊʏɨɤɯʉɵ])([^ː ˈˌ]+) \1(?= |$)/g, '$1ː'], [/\bt (t[sʃʂɕ])(?= |$)/g, '$1ː'], [/\bd (d[zʒʐʑ])(?= |$)/g, '$1ː']];

/** Two of the same consonant are a long one. */
export const lengthened = (phonemes: string): string => change(phonemes, LONG);

const change = (text: string, changes: Changes): string => changes.reduce((result, [from, to]) => result.replace(from, to), text);

/** The pronunciation as the dictionaries have it, or null if it has a sound that is not known. */
export function toPhonemes(ipa: string, changes: Changes): string | null {
  if (/\.\.|…/.test(ipa)) return null;
  // Ties tell an affricate from two sounds, so they are looked at before they go.
  const tied = ipa.normalize('NFD').trim().replaceAll(/([td])[\u0361\u035c]([szʃʒʂʐɕʑ])/g, '$1\u2060$2');
  const text = change(change(tied, changes), GENERAL);
  if (!text || /[\s\-~,]/.test(text)) return null;
  const phonemes: string[] = [];
  let stress = '';
  for (let at = 0; at < text.length;) {
    if (text[at] === 'ˈ' || text[at] === 'ˌ') {
      stress = text[at++]!;
      continue;
    }
    let found = '';
    let end = at;
    for (let length = 1; length <= 8 && at + length <= text.length; length++) {
      const raw = text.slice(at, at + length);
      // Without a tie, a t before an s is a sound of its own.
      if (/^[td][szʃʒʂʐɕʑ]/.test(raw)) break;
      const one = raw.replace('\u2060', '');
      if (one !== raw.replaceAll('\u2060', '') || (raw.endsWith('\u2060'))) continue;
      if (isPhoneme(one)) [found, end] = [one, at + length];
    }
    if (!found) return null;
    if (stress && isVowel(found)) [found, stress] = [stress + found, ''];
    phonemes.push(found.normalize('NFC'));
    at = end;
  }
  return change(phonemes.join(' '), LONG);
}

/** Moves nothing, but marks the only vowel of a short word, for which Wiktionary mostly leaves out the stress. */
export function withStress(phonemes: string): string {
  if (/ˈ/.test(phonemes)) return phonemes;
  if (/ˌ/.test(phonemes)) return phonemes.replace('ˌ', 'ˈ');
  const all = phonemes.split(' ');
  const vowels = all.flatMap((one, i) => (isVowel(one) ? [i] : []));
  if (vowels.length === 1) all[vowels[0]!] = `ˈ${all[vowels[0]!]}`;
  return all.join(' ');
}
