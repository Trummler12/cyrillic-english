import type { Grapheme, Position, ScriptPack } from '../script-pack.ts';

/** After a ու, also one for a w, no second one follows. */
const AFTER_U: Position = '~u';
/** After ի, յ and ո, ե is still written for an e, as in "դիետա" and "պոետ". */
const BEFORE_E: Position = '~before-e';
/** Where ե would be read as "ye". Only at the start of a word is ո read as "vo". */
const APART: Position[] = ['start', 'vowel'];

/** Letters by their sounds. */
const letters = (pairs: Readonly<Record<string, string>>): Grapheme[] =>
  Object.entries(pairs).map(([text, sounds]) => ({ text, sounds }));

const graphemes: Grapheme[] = [
  ...letters({
    բ: 'b', գ: 'ɡ', դ: 'd', վ: 'v', զ: 'z', ժ: 'ʒ', լ: 'l', խ: 'x', հ: 'h', մ: 'm', ն: 'n', շ: 'ʃ', ս: 's', ֆ: 'f',
    ձ: 'd͡ z', ջ: 'd͡ ʒ',
    // Armenian tells p, t, k, ts and ch with a breath from those without. Loanwords take p, t and k
    // without one, as in "պարկ" and "տաքսի", and the others with one, as in "պիցցա" and "չիփս".
    պ: 'p', տ: 't', կ: 'k', ց: 't͡ s', չ: 't͡ ʃ',
  }),
  // A rolled r, which words begin with, as in "ռադիո", and a tapped one.
  { text: 'ռ', sounds: 'r', after: ['start'] },
  { text: 'ր', sounds: 'r', notAfter: ['start'] },
  // There is no th; names such as "Էլիզաբեթ" have the t with a breath for it.
  { text: 'թ', sounds: 'θ', penalty: 0.25 },
  // As in "բանկ" and "Վաշինգտոն".
  { text: 'նկ', sounds: 'ŋ k', penalty: 0.1 },
  { text: 'նգ', sounds: 'ŋ ɡ', penalty: 0.1 },
  { text: 'նգ', sounds: 'ŋ', penalty: 0.2 },

  { text: 'ա', sounds: 'a' },
  { text: 'ի', sounds: 'i', leaves: BEFORE_E },
  // A letter for the schwa.
  { text: 'ը', sounds: 'ə' },
  { text: 'է', sounds: 'ɛ', after: APART },
  { text: 'ե', sounds: 'ɛ', notAfter: APART },
  { text: 'օ', sounds: 'ɔ', after: ['start'], leaves: BEFORE_E },
  { text: 'ո', sounds: 'ɔ', notAfter: ['start'], leaves: BEFORE_E },
  { text: 'ու', sounds: 'u', notAfter: [AFTER_U], leaves: AFTER_U },

  // As in "ուիքենդ" and "շոու", but "Հոլիվուդ".
  { text: 'ու', sounds: 'w', notAfter: [AFTER_U], leaves: AFTER_U },
  { text: 'վու', sounds: 'w u', leaves: AFTER_U, penalty: 0.1 },

  { text: 'յ', sounds: 'j', notAfter: ['consonant'], leaves: BEFORE_E },
  { text: 'յ', sounds: 'j', after: ['consonant'], only: ['en'], leaves: BEFORE_E },
  { text: 'յ', sounds: 'j', after: ['consonant'], except: ['en'], leaves: BEFORE_E, penalty: 0.1 },
  { text: 'ե', sounds: 'j ɛ', after: ['start'] },

  // Languages other than English have an i there: "միլիոն", "ռադիո", "Յուլիա".
  ...([['իո', 'j ɔ'], ['իա', 'j a'], ['իե', 'j ɛ'], ['իե', 'j ɘ']] as const).map(([text, sounds]): Grapheme => (
    { text, sounds, after: ['consonant'], except: ['en'], strict: true, penalty: 0.03, leaves: text === 'իո' ? BEFORE_E : 'vowel' })),

  // For ü and ö, as in "Մյունխեն" and "Քյոլն".
  { text: 'յու', sounds: 'y', leaves: AFTER_U, penalty: 0.2 },
  { text: 'յու', sounds: 'j y', leaves: AFTER_U, penalty: 0.2 },
  { text: 'յո', sounds: 'ø', leaves: BEFORE_E, penalty: 0.2 },
  // For the stressed vowel of "surf", as in "սերֆինգ".
  { text: 'ե', sounds: 'ɜ', notAfter: APART, penalty: 0.2 },
  { text: 'է', sounds: 'ɜ', after: APART, penalty: 0.2 },
  // The weak e of German endings.
  { text: 'ե', sounds: 'ɘ', notAfter: APART, except: ['en'], penalty: 0.1 },
  { text: 'է', sounds: 'ɘ', after: APART, except: ['en'], penalty: 0.1 },
];

export const armenianEastern: ScriptPack = {
  lang: 'hy',
  graphemes,
};
