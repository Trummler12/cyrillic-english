import { ALL_LETTERS, ENGLISH_TH, type Grapheme, type Position, type ScriptPack, SPANISH_Z } from '../script-pack.ts';

/** After и, which leads to the next vowel by itself: "Италия", "радио". */
const AFTER_I: Position = '~after-i';
const APART: Position[] = ['start', 'vowel'];
/** After с, a ц would not be heard as another с. */
const AFTER_S: Position = '~after-s';
const CONSONANT: Position[] = ['consonant', AFTER_S];

const graphemes: Grapheme[] = [
  ...Object.entries({
    п: 'p', б: 'b', т: 't', д: 'd', к: 'k', г: 'ɡ', ғ: 'ɣ', ф: 'f', в: 'v', з: 'z', ш: 'ʃ', ж: 'ʒ', х: 'x', ҳ: 'h',
    ч: 't͡ ʃ', ҷ: 'd͡ ʒ', м: 'm', н: 'n', л: 'l', р: 'r',
  }).map(([text, sounds]): Grapheme => ({ text, sounds })),
  // The alphabet has had no ц since 1998. It is тс after a vowel and с elsewhere: "конститутсия", but "сирк" and "функсия".
  { text: 'с', sounds: 's', leaves: AFTER_S },
  { text: 'тс', sounds: 't͡ s', after: ['vowel', AFTER_I, AFTER_S] },
  { text: 'с', sounds: 't͡ s', after: ['start', 'consonant'] },
  // One is enough for a long one, as in "pizza".
  ...['t t͡ s', 't͡ t͡ s', 't͡ s t͡ s'].map((sounds): Grapheme => ({ text: 'тс', sounds, after: ['vowel', AFTER_I] })),
  ...ENGLISH_TH,
  // There is no ŋ by itself, but in "ранг" and "банк".
  { text: 'нк', sounds: 'ŋ k', penalty: 0.1 },
  { text: 'нг', sounds: 'ŋ ɡ', penalty: 0.1 },
  { text: 'нг', sounds: 'ŋ', penalty: 0.2 },

  { text: 'а', sounds: 'a', notAfter: [AFTER_I] },
  { text: 'а', sounds: 'ə', unstressed: true, notAfter: [AFTER_I], except: ['fr', 'id', 'ro'] },
  ...['ɔ', 'o̞'].map((sounds): Grapheme => ({ text: 'о', sounds })),
  { text: 'у', sounds: 'u' },
  // As in "Ҳолливуд".
  { text: 'ву', sounds: 'w u' },
  // Between u and ö, as in "Рӯдакӣ" and "кӯҳ".
  { text: 'ӯ', sounds: 'ɵ' },
  { text: 'ӯ', sounds: 'ø', penalty: 0.05 },
  // At the end, a stressed i has a letter of its own: "зиндагӣ", but "моҳи".
  { text: 'и', sounds: 'i', notAtEnd: true, leaves: AFTER_I },
  { text: 'и', sounds: 'i', atEnd: true, unstressed: true },
  { text: 'ӣ', sounds: 'i', atEnd: true, unusual: 1 },
  // There has been no ы since 1998 either: "Руминия".
  ...['ɨ', 'ɯ'].map((sounds): Grapheme => ({ text: 'и', sounds, leaves: AFTER_I })),
  // At the start of a word and after a vowel, е begins with a j, so that э stands there.
  ...['ɛ', 'e'].flatMap((sounds): Grapheme[] => [{ text: 'е', sounds, after: [...CONSONANT, AFTER_I] }, { text: 'э', sounds, after: APART }]),

  { text: 'й', sounds: 'j', after: [...APART, AFTER_I] },
  // After a consonant as well, as in "дунё" and "дарё".
  ...['j ɔ', 'j o', 'j o̞'].map((sounds): Grapheme => ({ text: 'ё', sounds })),
  // As in "Бёрн".
  ...['j ø', 'j œ'].map((sounds): Grapheme => ({ text: 'ё', sounds, after: CONSONANT })),
  { text: 'ю', sounds: 'j u' },
  { text: 'я', sounds: 'j a' },
  { text: 'я', sounds: 'j ə', unstressed: true },
  { text: 'я', sounds: 'a', after: [AFTER_I], penalty: 0.02 },
  { text: 'я', sounds: 'ə', after: [AFTER_I], unstressed: true, penalty: 0.02 },
  // As in "пйеса" and "барйер".
  ...['j ɛ', 'j e'].flatMap((sounds): Grapheme[] => [{ text: 'е', sounds, after: [...APART, AFTER_I] }, { text: 'йе', sounds, after: CONSONANT }]),
  // Letters that follow a soft consonant of the source.
  ...['ʲ', 'ʝ'].flatMap((soft) => Object.entries({ ɔ: 'ё', o: 'ё', ø: 'ё', œ: 'ё', u: 'ю', a: 'я', ə: 'я', ɛ: 'е', e: 'е' }).map(([vowel, text]): Grapheme => ({ text, sounds: `${soft} ${vowel}`, after: CONSONANT }))),
  // As in "Мюнхен".
  { text: 'ю', sounds: 'y', after: CONSONANT, penalty: 0.1 },
  { text: 'ю', sounds: 'j y', penalty: 0.1 },
];

const WEAK_E: Grapheme[] = [{ text: 'е', sounds: 'ə', after: [...CONSONANT, AFTER_I], penalty: 0.1 }, { text: 'э', sounds: 'ə', after: APART, penalty: 0.1 }];
/** An ӯ would only be a little closer. */
const NORDIC_U: Grapheme[] = [{ text: 'у', sounds: 'ʉ̞' }, { text: 'ю', sounds: 'j ʉ̞' }];

export const cyrillicTajik: ScriptPack = {
  lang: 'tg-Cyrl',
  follows: ALL_LETTERS,
  // The place in a word decides between letters such as и and ӣ. Without a ц, none is left that could be favoured.
  distinct: true,
  additions: {
    ...SPANISH_Z, fr: WEAK_E, id: WEAK_E, ro: WEAK_E, no: NORDIC_U, sv: NORDIC_U,
    // As in "Тирново".
    bg: [{ text: 'и', sounds: 'ɤ', leaves: AFTER_I }],
  },
  graphemes,
};
