import { ALL_LETTERS, type Grapheme, type Position, type ScriptPack } from '../script-pack.ts';

// Kazakh takes most loanwords over from Russian, with their Russian spelling. This pack goes by the sounds of its own
// letters instead. Several of them fit English better than any Russian letter: ә, ң, һ, і, ұ and ы.

/** After и, which leads to the next vowel by itself: "ие", "қиын". */
const AFTER_I: Position = '~after-i';
/** After і, which does not, but where the two are written ия at the end. */
const AFTER_SHORT_I: Position = '~after-short-i';
/** After й, where an э would only spell out what е says by itself. */
const AFTER_J: Position = '~after-j';
const APART: Position[] = ['start', 'vowel', AFTER_SHORT_I];
const CONSONANT: Position[] = ['consonant'];

const graphemes: Grapheme[] = [
  // Soft consonants before no vowel, as in the Spanish "Севилья" or the Hungarian "Надь".
  ...Object.entries({ нь: 'ɲ', ль: 'ʎ', ть: 'c', дь: 'ɟ' }).map(([text, sounds]): Grapheme => ({ text, sounds })),
  // After a soft consonant, е begins with no j of its own.
  ...['ʲ ɛ', 'ʲ e'].map((sounds): Grapheme => ({ text: 'е', sounds, after: CONSONANT })),
  ...['ʝ ɔ', 'ʝ o'].map((sounds): Grapheme => ({ text: 'ьо', sounds, after: CONSONANT })),
  ...['ʲ ɔ', 'ʲ o'].map((sounds): Grapheme => ({ text: 'ё', sounds, after: CONSONANT })),
  ...Object.entries({
    п: 'p', б: 'b', т: 't', д: 'd', к: 'k', г: 'ɡ', ф: 'f', в: 'v', с: 's', з: 'z', ш: 'ʃ', ж: 'ʒ', х: 'x', һ: 'h',
    ц: 't͡ s', ч: 't͡ ʃ', дж: 'd͡ ʒ', м: 'm', н: 'n', л: 'l', р: 'r',
  }).map(([text, sounds]): Grapheme => ({ text, sounds })),
  // There is no th.
  { text: 'з', sounds: 'ð', penalty: 0.2 },
  { text: 'с', sounds: 'θ', penalty: 0.2 },
  // As in "теңге". No word begins with it.
  { text: 'ң', sounds: 'ŋ', after: ['vowel', AFTER_I, AFTER_SHORT_I, AFTER_J] },

  { text: 'а', sounds: 'a' },
  { text: 'ә', sounds: 'æ' },
  { text: 'о', sounds: 'o' },
  { text: 'о', sounds: 'ɔ', penalty: 0.1 },
  { text: 'ө', sounds: 'ɵ' },
  // In English, ю stands there.
  { text: 'ұ', sounds: 'ʊ', only: ['en'], notAfter: [AFTER_I] },
  { text: 'ұ', sounds: 'ʊ', except: ['en'] },
  { text: 'ү', sounds: 'ʏ' },
  { text: 'ү', sounds: 'y', penalty: 0.05 },
  { text: 'ы', sounds: 'ə', notAtEnd: true },
  ...['ɨ', 'ɯ'].map((sounds): Grapheme => ({ text: 'ы', sounds, notAfter: [AFTER_I, AFTER_SHORT_I] })),
  { text: 'ы', sounds: 'ə', atEnd: true, notAfter: [AFTER_I, AFTER_SHORT_I] },
  // As in "Австралия".
  { text: 'я', sounds: 'ə', after: [AFTER_I], atEnd: true, penalty: 0.1 },
  { text: 'я', sounds: 'a', after: [AFTER_I], penalty: 0.02 },
  // The same in British, where the i is short: "area". A stressed one is a diphthong, as in "here".
  { text: 'ия', sounds: 'ɪ ə', after: CONSONANT, atEnd: true, unstressed: true, penalty: 0.1 },
  { text: 'іы', sounds: 'ɪ ə', atEnd: true, penalty: 0.11 },
  { text: 'і', sounds: 'ɪ', leaves: AFTER_SHORT_I },
  { text: 'и', sounds: 'i', leaves: AFTER_I },
  // At the start of a word and after a vowel, е begins with a j, so that э stands there.
  { text: 'е', sounds: 'ɛ', after: [...CONSONANT, AFTER_I] },
  { text: 'е', sounds: 'e', after: [...CONSONANT, AFTER_I] },
  { text: 'э', sounds: 'ɛ', after: APART },
  { text: 'э', sounds: 'e', after: APART },
  ...['ɛ', 'e', 'ɘ'].map((sounds): Grapheme => ({ text: 'э', sounds, after: [AFTER_J], penalty: 0.2 })),

  // One letter for u and w: "тау", "су", "уақыт".
  { text: 'у', sounds: 'u' },
  { text: 'у', sounds: 'w' },
  { text: 'у', sounds: 'w u', penalty: 0.08 },

  { text: 'й', sounds: 'j', after: [...APART, AFTER_I, AFTER_J], leaves: AFTER_J },
  // и holds a j before another vowel, as in "қиын".
  { text: 'и', sounds: 'j', after: CONSONANT, leaves: AFTER_I, notAtEnd: true, penalty: 0.05 },
  { text: 'ю', sounds: 'j u' },
  // Rather than "иұ" or "йұ", as in "security" and "Europe".
  { text: 'ю', sounds: 'j ʊ', only: ['en'], penalty: 0.05 },
  { text: 'я', sounds: 'j a' },
  { text: 'е', sounds: 'j ɛ', after: [...APART, AFTER_J] },
  { text: 'е', sounds: 'j e', after: [...APART, AFTER_J] },
  { text: 'е', sounds: 'j ɘ', after: [...APART, AFTER_J], penalty: 0.1 },

  { text: 'ө', sounds: 'ø', penalty: 0.05 },
  // The weak e of German endings.
  { text: 'е', sounds: 'ɘ', after: [...CONSONANT, AFTER_I], penalty: 0.1 },
  { text: 'э', sounds: 'ɘ', after: APART, penalty: 0.1 },
];

export const cyrillicKazakh: ScriptPack = {
  lang: 'kk-Cyrl',
  follows: ALL_LETTERS,
  graphemes,
};
