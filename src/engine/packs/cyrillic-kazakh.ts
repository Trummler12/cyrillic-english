import type { Grapheme, Position, ScriptPack } from '../script-pack.ts';

// Kazakh takes most loanwords over from Russian, with their Russian spelling. This pack goes by the sounds of its own
// letters instead. Several of them fit English better than any Russian letter: ә, ң, һ, і, ұ and ы.

/** After и, which leads to the next vowel by itself: "ие", "қиын". */
const AFTER_I: Position = '~after-i';
const APART: Position[] = ['start', 'vowel'];
const CONSONANT: Position[] = ['consonant'];

const graphemes: Grapheme[] = [
  ...Object.entries({
    п: 'p', б: 'b', т: 't', д: 'd', к: 'k', г: 'ɡ', ф: 'f', в: 'v', с: 's', з: 'z', ш: 'ʃ', ж: 'ʒ', х: 'x', һ: 'h',
    ц: 't͡ s', ч: 't͡ ʃ', дж: 'd͡ ʒ', м: 'm', н: 'n', л: 'l', р: 'r',
  }).map(([text, sounds]): Grapheme => ({ text, sounds })),
  // There is no th.
  { text: 'з', sounds: 'ð', penalty: 0.2 },
  { text: 'с', sounds: 'θ', penalty: 0.2 },
  // As in "теңге". No word begins with it.
  { text: 'ң', sounds: 'ŋ', after: ['vowel', AFTER_I] },

  { text: 'а', sounds: 'a' },
  { text: 'ә', sounds: 'æ' },
  { text: 'о', sounds: 'o' },
  { text: 'о', sounds: 'ɔ', penalty: 0.1 },
  { text: 'ө', sounds: 'ɵ' },
  { text: 'ұ', sounds: 'ʊ' },
  { text: 'ү', sounds: 'ʏ' },
  { text: 'ү', sounds: 'y', penalty: 0.05 },
  { text: 'ы', sounds: 'ə', notAtEnd: true },
  { text: 'ы', sounds: 'ə', atEnd: true, notAfter: [AFTER_I] },
  // As in "Австралия".
  { text: 'я', sounds: 'ə', after: [AFTER_I], atEnd: true, penalty: 0.1 },
  { text: 'я', sounds: 'a', after: [AFTER_I], penalty: 0.02 },
  { text: 'і', sounds: 'ɪ' },
  { text: 'и', sounds: 'i', leaves: AFTER_I },
  // At the start of a word and after a vowel, е begins with a j, so that э stands there.
  { text: 'е', sounds: 'ɛ', after: [...CONSONANT, AFTER_I] },
  { text: 'е', sounds: 'e', after: [...CONSONANT, AFTER_I] },
  { text: 'э', sounds: 'ɛ', after: APART },
  { text: 'э', sounds: 'e', after: APART },

  // One letter for u and w: "тау", "су", "уақыт".
  { text: 'у', sounds: 'u' },
  { text: 'у', sounds: 'w' },
  { text: 'у', sounds: 'w u', penalty: 0.08 },

  { text: 'й', sounds: 'j', after: [...APART, AFTER_I] },
  // и holds a j before another vowel, as in "қиын".
  { text: 'и', sounds: 'j', after: CONSONANT, leaves: AFTER_I, notAtEnd: true, penalty: 0.05 },
  { text: 'ю', sounds: 'j u' },
  { text: 'я', sounds: 'j a' },
  { text: 'е', sounds: 'j ɛ', after: APART },
  { text: 'е', sounds: 'j e', after: APART },
  { text: 'е', sounds: 'j ɘ', after: APART, penalty: 0.1 },

  { text: 'ө', sounds: 'ø', penalty: 0.05 },
  // The weak e of German endings.
  { text: 'е', sounds: 'ɘ', after: [...CONSONANT, AFTER_I], penalty: 0.1 },
  { text: 'э', sounds: 'ɘ', after: APART, penalty: 0.1 },
];

export const cyrillicKazakh: ScriptPack = {
  lang: 'kk-Cyrl',
  graphemes,
};
