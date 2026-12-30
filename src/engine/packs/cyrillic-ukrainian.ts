import { ALL_LETTERS, ENGLISH_TH, type Grapheme, MALAY_W, POLISH_L, type Position, type ScriptPack, SPANISH_Z } from '../script-pack.ts';

/** и does not stand before another vowel, where і does. */
const OPEN: Position = 'open';
/** Neither does й before one, except in йо: the two make one letter, such as я. */
const AFTER_J: Position = 'soft';
const NO_VOWEL: Position[] = [OPEN, AFTER_J];
const APART: Position[] = ['start', 'vowel'];
// Made with the tip of the tongue: these turn soft before і, є, ю and я, and take ь.
const PAIRED: Position[] = ['consonant'];
// The others stay hard, and take an apostrophe before a j.
const HARD: Position[] = ['hard'];

const graphemes: Grapheme[] = [
  { text: 'п', sounds: 'p', leaves: 'hard' },
  { text: 'б', sounds: 'b', leaves: 'hard' },
  { text: 'т', sounds: 't' },
  { text: 'д', sounds: 'd' },
  ...ENGLISH_TH,
  { text: 'к', sounds: 'k', leaves: 'hard' },
  { text: 'ґ', sounds: 'ɡ', leaves: 'hard' },
  { text: 'ф', sounds: 'f', leaves: 'hard' },
  { text: 'в', sounds: 'v', leaves: 'hard' },
  { text: 'с', sounds: 's' },
  { text: 'з', sounds: 'z' },
  { text: 'ш', sounds: 'ʃ', leaves: 'hard' },
  { text: 'ж', sounds: 'ʒ', leaves: 'hard' },
  { text: 'щ', sounds: 'ʃ t͡ ʃ', leaves: 'hard' },
  { text: 'ч', sounds: 't͡ ʃ', leaves: 'hard' },
  { text: 'дж', sounds: 'd͡ ʒ', leaves: 'hard' },
  { text: 'ц', sounds: 't͡ s' },
  { text: 'дз', sounds: 'd͡ z' },
  // A voiced h, which stands for the English one in most loanwords (§ 122); х is only usual in some, such as "хобі".
  { text: 'г', sounds: 'h', leaves: 'hard', penalty: 0.1 },
  { text: 'х', sounds: 'x', leaves: 'hard' },
  { text: 'м', sounds: 'm', leaves: 'hard' },
  { text: 'н', sounds: 'n' },
  { text: 'л', sounds: 'l' },
  { text: 'р', sounds: 'r', leaves: 'hard' },
  // Soft consonants before no vowel, as in the Spanish "Севилья" or the Hungarian "Надь".
  ...Object.entries({ нь: 'ɲ', ль: 'ʎ', ть: 'c', дь: 'ɟ' }).map(([text, sounds]): Grapheme => ({ text, sounds, leaves: 'hard' })),
  // As in "банк" and "ґанґ"; there is no ŋ by itself.
  { text: 'нк', sounds: 'ŋ k', leaves: 'hard', penalty: 0.1 },
  { text: 'нґ', sounds: 'ŋ ɡ', leaves: 'hard', penalty: 0.1 },
  { text: 'нґ', sounds: 'ŋ', leaves: 'hard', penalty: 0.2 },

  // An English w is в, as in "вікенд", but у in "шоу" and "браузер" (orthography of 2019, § 124, 131 and 133).
  { text: 'в', sounds: 'w', after: ['start', ...PAIRED, ...HARD], leaves: 'hard', penalty: 0.05 },
  { text: 'у', sounds: 'w', after: ['vowel', AFTER_J], except: ['id'] },

  { text: 'а', sounds: 'a', notAfter: NO_VOWEL },
  { text: 'а', sounds: 'ɐ', unstressed: true, notAfter: NO_VOWEL },
  { text: 'е', sounds: 'ɛ', notAfter: NO_VOWEL },
  { text: 'е', sounds: 'e', unstressed: true, notAfter: NO_VOWEL },
  { text: 'о', sounds: 'ɔ', notAfter: [OPEN] },
  { text: 'о', sounds: 'o', unstressed: true, notAfter: [OPEN] },
  { text: 'у', sounds: 'u', notAfter: NO_VOWEL },
  { text: 'у', sounds: 'ʊ', unstressed: true, notAfter: NO_VOWEL },
  { text: 'и', sounds: 'ɪ', after: [...PAIRED, ...HARD], leaves: OPEN },
  ...['ɨ', 'ɯ'].map((sounds): Grapheme => ({ text: 'и', sounds, after: [...PAIRED, ...HARD], leaves: OPEN })),
  ...['ʲ ɔ', 'ʲ o'].map((sounds): Grapheme => ({ text: 'ьо', sounds, after: PAIRED })),
  { text: 'і', sounds: 'i', after: ['start', ...HARD] },
  { text: 'і', sounds: 'i', after: PAIRED, softens: true },
  // After a vowel, a foreign i is written ї, as in "круїз", though it begins with j.
  // Not for the end of a diphthong, which is й.
  { text: 'ї', sounds: 'i', length: 'long', after: ['vowel'], penalty: 0.1 },
  { text: 'ї', sounds: 'ɪ', after: ['vowel'], penalty: 0.2 },
  // Ukrainian has no ɜ; loanwords such as "серфінг" use е (§ 135).
  { text: 'е', sounds: 'ɜ', notAfter: NO_VOWEL, penalty: 0.2 },
  // Nor ö, as in "Кельн".
  { text: 'е', sounds: 'ø', notAfter: NO_VOWEL, penalty: 0.2 },

  // These soften the consonant before them.
  { text: 'є', sounds: 'ɛ', after: PAIRED, softens: true },
  { text: 'ю', sounds: 'u', after: PAIRED, softens: true },
  { text: 'я', sounds: 'a', after: PAIRED, softens: true },
  // For ü, as in "Цюрих", and in "Мюнхен" without an apostrophe, which would tell of a j.
  { text: 'ю', sounds: 'u̟', after: PAIRED, softens: true },
  { text: 'ю', sounds: 'y', after: HARD, penalty: 0.15 },
  { text: 'ю', sounds: 'y', after: APART, penalty: 0.25 },

  // The same letters begin with j everywhere else. After a consonant, ь or an apostrophe tells so.
  { text: 'й', sounds: 'j', after: [...APART, OPEN, AFTER_J], leaves: AFTER_J },
  // As in "каньйон" and "район".
  { text: 'ьйо', sounds: 'j ɔ', after: PAIRED },
  ...['ʝ ɔ', 'ʝ o'].map((sounds): Grapheme => ({ text: 'ьйо', sounds, after: PAIRED })),
  { text: 'йо', sounds: 'j ɔ', after: HARD, except: ['es', 'ro'] },
  ...([
    ['є', 'j ɛ', false], ['є', 'j e', true], ['ї', 'j i', false],
    ['ю', 'j u', false], ['ю', 'j ʊ', true], ['я', 'j a', false], ['я', 'j ɐ', true],
  ] as const).flatMap(([text, sounds, unstressed]): Grapheme[] => [
    { text, sounds, after: APART, unstressed },
    // ї never follows ь.
    ...(text === 'ї' ? [] : [{ text: `ь${text}`, sounds, after: PAIRED, unstressed }]),
    { text: `’${text}`, sounds, after: HARD, unstressed },
  ]),
];

/** As in "Антоніо". Elsewhere, a j tells that it is one syllable. */
const ROMANCE_IO: Grapheme[] = [{ text: 'іо', sounds: 'j ɔ', after: [...PAIRED, ...HARD] }];

export const cyrillicUkrainian: ScriptPack = {
  lang: 'uk-Cyrl',
  follows: ALL_LETTERS,
  // An є only stands after a consonant that is soft, and the place in a word decides where й stands.
  favoured: 'чшщцьюя',
  // As in "де Голль" and "Рено".
  additions: { es: [...SPANISH_Z.es!, ...ROMANCE_IO], ro: ROMANCE_IO, bg: [{ text: 'и', sounds: 'ɤ', after: [...PAIRED, ...HARD], leaves: OPEN, penalty: 0.1 }], tr: [{ text: 'і', sounds: 'ɯ', after: ['start'], penalty: 0.1 }], pl: POLISH_L, id: MALAY_W, fi: [{ text: 'я', sounds: 'æ', after: [...PAIRED, 'hard'], penalty: 0.04 }, { text: 'я', sounds: 'j æ', penalty: 0.04 }], fr: [{ text: 'е', sounds: 'ə', notAfter: NO_VOWEL, penalty: 0.1 }] },
  graphemes,
};
