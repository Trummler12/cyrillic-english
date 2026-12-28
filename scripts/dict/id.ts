import { fromWiktionary } from './from-wiktionary.ts';
import { reader, stressedAt } from './spelling.ts';
import type { Dictionaries } from './sources.ts';

/** Only the e has two sounds, which texts do not tell apart. Dictionaries mark the one that is no schwa. */
const letters = reader([
  [/ngg/, 'ŋ ɡ'], [/ng/, 'ŋ'], [/ny/, 'ɲ'], [/sy/, 'ʃ'], [/kh/, 'x'], [/n(?=kan)/, 'n'], [/n(?=[kg])/, 'ŋ'], [/c/, 'tʃ'], [/j/, 'dʒ'], [/g/, 'ɡ'], [/y/, 'j'], [/v/, 'f'], [/q/, 'k'], [/x/, 'k s'],
  ...['b', 'd', 'f', 'h', 'k', 'l', 'm', 'n', 'p', 'r', 's', 't', 'w', 'z'].map((one) => [new RegExp(one), one] as const),
  // "Pantai" and "kerbau", but "air" and "laut".
  [/(?<=[ao])i$/, 'j'], [/(?<=a)u$/, 'w'],
  [/a/, 'a'], [/[èé]/, 'e'], [/(?<=^[bks])e(?=[aiou])/, 'ə'], [/e(?=[aiou]|$)|(?<=[aiou])e/, 'e'], [/e/, 'ə'], [/i/, 'i'], [/o/, 'o'], [/u/, 'u'],
]);

/** The stress is on the vowel before the last, unless that is a schwa. */
function stressed(phonemes: string): string {
  const usual = stressedAt(phonemes, -2);
  return usual.includes('ˈə') ? stressedAt(phonemes, -1) : usual;
}

function read(form: string): string | null {
  const phonemes = letters(form.normalize('NFC'));
  return phonemes && stressed(phonemes);
}

const ENDING = /(?:kan|an|i)?(?:nya|ku|mu|lah|kah|pun)?$/;
/** What stands before a word: with "me" and "pe", its first consonant may be gone, as in "menulis" from "tulis". */
const BEGINNINGS: readonly (readonly [RegExp, readonly string[]])[] = [
  [/^(?:memper|diper|berke|keter|pember|di|ke|se|ter|ber|be|ku|kau|me|pe|per)/, ['']],
  [/^(?:me|pe)(?=m)/, ['p']], [/^(?:mem|pem)/, ['', 'p']], [/^(?:men|pen)/, ['', 't']], [/^(?:meng|peng)/, ['', 'k']], [/^(?:menge|penge)/, ['']], [/^(?:meny|peny)/, ['s']],
];

/** Words with endings and beginnings that Wiktionary does not list, if it has what is between them. */
function derive(word: string, formsOf: (word: string) => string[]): string[] {
  // The forms with a mark say more.
  const known = (stem: string): string[] => formsOf(stem).sort((a, b) => Number(/[èé]/.test(b)) - Number(/[èé]/.test(a)));
  const long = ENDING.exec(word)?.[0] ?? '';
  // "Tembakan" is "tembak" with "an", not "temba" with "kan". "Tekan" comes first where it is a word itself.
  const short = long.replace(/^kan/, 'an');
  const stems = [...new Set([word, word.slice(0, word.length - long.length), word.replace(/(?:nya|ku|mu|lah|kah|pun)$/, ''), word.slice(0, word.length - short.length)])].filter((stem) => stem.length > 2);
  for (const stem of stems) {
    const after = word.slice(stem.length);
    if (after) for (const form of known(stem)) return [form + after];
    for (const [pattern, lost] of BEGINNINGS) {
      const before = pattern.exec(stem)?.[0];
      if (!before) continue;
      const rest = stem.slice(before.length);
      for (const first of lost) {
        if ((first + rest).length < 3) continue;
        for (const form of known(first + rest)) return [before + form.slice(first.length) + after];
      }
    }
  }
  return isNative(word) ? [word] : [];
}

/** Beginnings of words whose e is always a schwa. */
const WITH_SCHWA = /^(?:memper|diper|pember|keber|keter|seper|men[gy]?|pen[gy]?|me|pe|be|te|ke|se)r?/;
const SYLLABLES = /^(?:(?:ng|ny|sy|kh|[bcdghjklmnprstwy])?[aiou](?:ng|[hklmnprst])?(?![aiou]{2})){2,}$/;

/** Whether the letters of a word that Wiktionary lacks show that it is Indonesian, and how it sounds. */
function isNative(word: string): boolean {
  const rest = word.includes('e') ? word.replace(WITH_SCHWA, '') : word;
  if (!SYLLABLES.test(rest)) return false;
  return rest !== word || /n[gy][aiou]|ngg|sy[aiou]|(?:[aiou]h|[iu]k|kan|nya|lah|kah|pun|ku|mu)$/.test(word);
}

export const indonesian = (): Promise<Dictionaries> => fromWiktionary({
  language: 'Indonesian', code: 'id', // Without a vowel, it is an abbreviation. "Yg" is how "yang" is written in short.
  letters: /^(?:(?=.*[aeiou])[a-z]+|yg)$/,
  dialects: { 'id-id': (tags) => (tags.length === 0 ? 0.6 : tags.includes('Standard-Indonesian') ? 0.5 : null) },
  // Both sounds of an open e are the same letter. A k at the end is hardly heard, but names always have it.
  changes: [[/ɛ/g, 'e'], [/ɔ/g, 'o'], [/ɪ/g, 'i'], [/ʊ/g, 'u'], [/i̯/g, 'j'], [/u̯/g, 'w'], [/ʔ(?=[.ˈ]?[bdfɡhjklmnŋɲprstwz]|\/|\]|$)/g, 'k'], [/ʔ/g, ''], [/v/g, 'f']],
  // The nasal takes on the place of what follows, which no script shows.
  finish: (phonemes, word) => {
    // Without an e, the spelling tells all.
    if (!word.includes('e')) return read(word) ?? phonemes;
    const full = (/..e$/.test(word) ? phonemes.replace(/ə$/, 'e') : phonemes).replaceAll(/ɲ(?= (?:dʒ|tʃ))/g, 'n');
    return full.includes('ˈ') ? full : stressed(full);
  },
  marks: /e/,
  read,
  derive,
  usual: {
    ...Object.fromEntries('sumatra papua suharto majapahit borobudur prambanan'.split(' ').map((word) => [word, read(word)!])), soekarno: read('sukarno')!,
    indonesia: 'i n d o n ˈe s i a', yg: 'j ˈa ŋ', lelucon: read('lelucon')!, entah: read('entah')!, lolos: read('lolos')!, hei: 'h ˈe j', wah: read('wah')!, wow: 'w ˈo w',
    besok: 'b ˈe s o k', raja: 'r ˈa dʒ a', perang: 'p ə r ˈa ŋ', bebas: 'b ˈe b a s', merah: 'm ˈe r a h', jerman: 'dʒ ˈe r m a n', keren: 'k ə r ˈe n', beri: 'b ə r ˈi', berikan: 'b ə r ˈi k a n', deh: 'd e h', per: 'p ə r', ada: 'ˈa d a',
    email: 'ˈi m e l', mental: 'm ˈe n t a l', beres: 'b ˈe r e s', respon: 'r ˈe s p o n', elang: 'ə l ˈa ŋ', bela: 'b ˈe l a', letak: 'l ə t ˈa k', les: 'l e s', bel: 'b e l', real: 'r ˈe a l',
  },
});
