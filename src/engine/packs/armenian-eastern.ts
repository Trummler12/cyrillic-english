import { ALL_LETTERS, type Grapheme, type Position, type ScriptPack } from '../script-pack.ts';

/** After a ու, also one for a w, no second one follows. */
const AFTER_U: Position = '~u';
/** After ի, յ and ո, ե is still written for an e, as in "դիետա" and "պոետ". */
const BEFORE_E: Position = '~before-e';
/** Where ե would be read as "ye". Only at the start of a word is ո read as "vo". */
const APART: Position[] = ['start', 'vowel'];
const CONSONANT: Position[] = ['consonant'];

/** Letters by their sounds. */
const letters = (pairs: Readonly<Record<string, string>>): Grapheme[] =>
  Object.entries(pairs).map(([text, sounds]) => ({ text, sounds }));

const graphemes: Grapheme[] = [
  ...letters({
    բ: 'b', գ: 'ɡ', դ: 'd', վ: 'v', զ: 'z', ժ: 'ʒ', լ: 'l', խ: 'x', հ: 'h', մ: 'm', ն: 'n', շ: 'ʃ', ս: 's', ֆ: 'f',
    ձ: 'd͡ z', ջ: 'd͡ ʒ',
    // With a breath, as in "պիցցա" and "չիփս".
    ց: 't͡ s', չ: 't͡ ʃ',
  }),
  // Armenian tells p, t and k with a breath from those without. English names take the former, as in
  // "Բրեդ Փիթ" and "Մայքլ", and German ones the latter, as in "Կոբլենց" and "Շտուտգարտ".
  ...letters({ փ: 'p', թ: 't', ք: 'k' }).map((one): Grapheme => ({ ...one, only: ['en'] })),
  ...letters({ պ: 'p', տ: 't', կ: 'k' }).map((one): Grapheme => ({ ...one, except: ['en'] })),
  // A rolled r, which words begin with, as in "ռադիո", and a tapped one.
  { text: 'ռ', sounds: 'r', after: ['start'] },
  { text: 'ր', sounds: 'r', notAfter: ['start'] },
  // As in "Կալիֆոռնիա" and "Բեռն".
  { text: 'ռն', sounds: 'r n', notAfter: ['start'] },
  // There is no th; names such as "Էլիզաբեթ" have the t with a breath for it.
  { text: 'թ', sounds: 'θ', penalty: 0.25 },
  // As in "բանկ" and "Վաշինգտոն".
  { text: 'նք', sounds: 'ŋ k', only: ['en'], penalty: 0.1 },
  { text: 'նկ', sounds: 'ŋ k', except: ['en'], penalty: 0.1 },
  { text: 'նգ', sounds: 'ŋ ɡ', penalty: 0.1 },
  { text: 'նգ', sounds: 'ŋ', penalty: 0.2 },

  { text: 'ա', sounds: 'a' },
  { text: 'ի', sounds: 'i', leaves: BEFORE_E },
  // A letter for the schwa.
  { text: 'ը', sounds: 'ə' },
  { text: 'ը', sounds: 'ɯ' },
  { text: 'ի', sounds: 'ɨ', penalty: 0.1 },
  { text: 'է', sounds: 'ɛ', after: APART },
  { text: 'ե', sounds: 'ɛ', notAfter: APART },
  { text: 'օ', sounds: 'ɔ', after: ['start'], leaves: BEFORE_E },
  { text: 'ո', sounds: 'ɔ', notAfter: ['start'], leaves: BEFORE_E },
  { text: 'ու', sounds: 'u', notAfter: [AFTER_U], leaves: AFTER_U },

  // As in "ուիքենդ" and "շոու", but "Հոլիվուդ".
  { text: 'ու', sounds: 'w', notAfter: [AFTER_U], leaves: AFTER_U },
  { text: 'վու', sounds: 'w u', leaves: AFTER_U, penalty: 0.1 },

  { text: 'յ', sounds: 'j', notAfter: CONSONANT, leaves: BEFORE_E },
  { text: 'յ', sounds: 'j', after: CONSONANT, only: ['en'], leaves: BEFORE_E },
  { text: 'յ', sounds: 'ʝ', after: CONSONANT, leaves: BEFORE_E },
  // Other languages have an i there: "միլիոն", "ռադիո".
  { text: 'ի', sounds: 'j', after: CONSONANT, except: ['en'], leaves: BEFORE_E, penalty: 0.05 },
  { text: 'ե', sounds: 'j ɛ', after: ['start'] },

  // For ü and ö, as in "Մյունխեն" and "Քյոլն".
  { text: 'յու', sounds: 'y', leaves: AFTER_U, penalty: 0.2 },
  { text: 'յու', sounds: 'j y', leaves: AFTER_U, penalty: 0.2 },
  { text: 'յո', sounds: 'ø', leaves: BEFORE_E, penalty: 0.2 },
  // k and t have a breath before them, as in "Քյոլն" and "Թյուրինգիա".
  { text: 'քյու', sounds: 'k y', except: ['en'], leaves: AFTER_U, penalty: 0.15 },
  { text: 'թյու', sounds: 't y', except: ['en'], leaves: AFTER_U, penalty: 0.15 },
  { text: 'քյո', sounds: 'k ø', except: ['en'], leaves: BEFORE_E, penalty: 0.15 },
  { text: 'թյո', sounds: 't ø', except: ['en'], leaves: BEFORE_E, penalty: 0.15 },
  // For the stressed vowel of "surf", as in "սերֆինգ".
  { text: 'ե', sounds: 'ɜ', notAfter: APART, penalty: 0.2 },
  { text: 'է', sounds: 'ɜ', after: APART, penalty: 0.2 },
  // The weak e of German endings.
  { text: 'ե', sounds: 'ɘ', notAfter: APART, except: ['en'], penalty: 0.1 },
  { text: 'է', sounds: 'ɘ', after: APART, except: ['en'], penalty: 0.1 },
];

export const armenianEastern: ScriptPack = {
  lang: 'hy',
  follows: ALL_LETTERS,
  graphemes,
};
