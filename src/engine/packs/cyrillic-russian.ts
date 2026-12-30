import { ALL_LETTERS, ENGLISH_TH, type Grapheme, MALAY_W, POLISH_L, type Position, type ScriptPack, SPANISH_Z, UKRAINIAN } from '../script-pack.ts';

/** After й, where an э would only spell out what е says by itself. */
const AFTER_J: Position = '~after-j';
/** After и, the j of an е is heard anyway: "диета", "медиа" and "Даниел". */
const AFTER_I: Position = '~after-i';
const APART: Position[] = ['start', 'vowel', AFTER_J, AFTER_I];
// Consonants that are hard or soft depending on the next letter.
const PAIRED: Position[] = ['consonant'];
const ANY_CONSONANT: Position[] = [...PAIRED, 'hard', 'soft'];

const graphemes: Grapheme[] = [
  { text: 'п', sounds: 'p' },
  { text: 'б', sounds: 'b' },
  { text: 'т', sounds: 't' },
  { text: 'д', sounds: 'd' },
  ...ENGLISH_TH,
  { text: 'к', sounds: 'k' },
  { text: 'г', sounds: 'ɡ' },
  { text: 'ф', sounds: 'f' },
  { text: 'в', sounds: 'v' },
  { text: 'с', sounds: 's' },
  { text: 'з', sounds: 'z' },
  { text: 'ш', sounds: 'ʂ', leaves: 'hard' },
  { text: 'ж', sounds: 'ʐ', leaves: 'hard' },
  { text: 'х', sounds: 'x' },
  { text: 'ц', sounds: 't͡ s', leaves: 'hard' },
  { text: 'ч', sounds: 't͡ ɕ', leaves: 'soft' },
  // Held longer than an English consonant, so ш is the usual spelling. Turkish names never have щ: "Шехир".
  { text: 'щ', sounds: 'ɕ', leaves: 'soft', penalty: 0.15, except: ['tr'] },
  { text: 'м', sounds: 'm' },
  { text: 'н', sounds: 'n' },
  { text: 'л', sounds: 'l' },
  { text: 'р', sounds: 'r' },
  // Soft consonants before no vowel, as in the Spanish "Севилья" or the Hungarian "Надь".
  ...Object.entries({ нь: 'ɲ', ль: 'ʎ', ть: 'c', дь: 'ɟ' }).map(([text, sounds]): Grapheme => ({ text, sounds, leaves: 'soft' })),
  { text: 'й', sounds: 'j', after: APART, leaves: AFTER_J },
  // Russian has no ŋ, but readers know these spellings from loanwords such as "банк" and "митинг".
  { text: 'нк', sounds: 'ŋ k', penalty: 0.1 },
  { text: 'нг', sounds: 'ŋ ɡ', penalty: 0.1 },
  { text: 'нг', sounds: 'ŋ', penalty: 0.2 },

  { text: 'а', sounds: 'a' },
  // The one of French is an е, as in "Рено".
  { text: 'а', sounds: 'ə', unstressed: true, except: ['fr', 'id'] },
  { text: 'э', sounds: 'ɛ', after: APART },
  { text: 'эй', sounds: 'e j', after: APART, leaves: AFTER_J },
  // After a consonant, loanwords have an е even where it stays hard, as in "тест" and "интернет". An э there is rare.
  ...['ɛ', 'e'].map((sounds): Grapheme => ({ text: 'е', sounds, after: PAIRED, penalty: 0.05 })),
  { text: 'ей', sounds: 'e j', after: PAIRED, penalty: 0.05, leaves: AFTER_J },
  { text: 'э', sounds: 'ɛ', after: PAIRED, penalty: 0.15 },
  { text: 'эй', sounds: 'e j', after: PAIRED, penalty: 0.15, leaves: AFTER_J },
  // Loanwords spell a foreign i with и, so ы is the last to win for being rare.
  { text: 'ы', sounds: 'ɨ', after: PAIRED, penalty: 0.1 },
  // Between o and ɔ. As a close o, it would be as far from the vowel of the British "not" as а is.
  { text: 'о', sounds: 'o̞' },
  { text: 'у', sounds: 'u' },
  { text: 'и', sounds: 'i', after: [...APART, 'soft'], leaves: AFTER_I },
  ...['ɛ', 'e'].map((sounds): Grapheme => ({ text: 'е', sounds, after: [AFTER_I], penalty: 0.02 })),

  // Russian has no ɜ; without a consonant to soften, names such as "Эрл" (Earl) use э.
  { text: 'э', sounds: 'ɜ', after: ['start'], penalty: 0.2 },

  // These soften the consonant before them.
  { text: 'и', sounds: 'i', after: PAIRED, softens: true, leaves: AFTER_I },
  { text: 'е', sounds: 'e', after: PAIRED, softens: true },
  { text: 'ё', sounds: 'ɵ', after: PAIRED, softens: true },
  { text: 'ю', sounds: 'u', after: PAIRED, softens: true },
  { text: 'я', sounds: 'a', after: PAIRED, softens: true },
  // Next to a soft consonant, у comes closer to ü, for which ю stands in "Мюллер", "Цюрих" and "юберменш".
  { text: 'ю', sounds: 'u̟', after: PAIRED, softens: true },
  { text: 'ю', sounds: 'y', after: ['soft', 'hard'], penalty: 0.15 },
  { text: 'ю', sounds: 'y', after: APART, penalty: 0.25 },
  // A foreign ö without a consonant before it, as in "Эрстед" for "Ørsted".
  { text: 'э', sounds: 'ø', after: APART, penalty: 0.2 },
  // The weak e of German endings, as in "Мерседес" and "Порше".
  { text: 'е', sounds: 'ɘ', after: [...PAIRED, 'soft', 'hard'], unstressed: true, penalty: 0.15 },
  { text: 'э', sounds: 'ɘ', after: APART, unstressed: true, penalty: 0.15 },
  // After a consonant that is soft in the source as well, no other letter would do.
  ...Object.entries({ 'ʲ ɛ': 'е', 'ʲ e': 'е', 'ʲ o': 'ё', 'ʲ ɔ': 'ё' }).map(([sounds, text]): Grapheme => ({ text, sounds, after: PAIRED })),
  // As in "сеньор" and "каньон".
  ...['ʝ o', 'ʝ ɔ'].map((sounds): Grapheme => ({ text: 'ьо', sounds, after: PAIRED })),
  // As in the Turkish "Йылмаз".
  { text: 'ы', sounds: 'ɯ', after: [...APART, ...PAIRED] },
  // ч and щ are always soft, so nothing changes there.
  { text: 'е', sounds: 'e', after: ['soft'] },
  { text: 'е', sounds: 'ɛ', after: ['soft'] },
  { text: 'ё', sounds: 'ɵ', after: ['soft'] },
  // ш, ж and ц are always hard, so и and е are read like ы and э, and ё comes close to о.
  { text: 'и', sounds: 'ɨ', after: ['hard'], leaves: AFTER_I },
  // Readers still know и there for a foreign i, from loanwords such as "суши".
  { text: 'и', sounds: 'i', after: ['hard'], penalty: 0.1, leaves: AFTER_I },
  { text: 'е', sounds: 'ɛ', after: ['hard'] },
  { text: 'ей', sounds: 'e j', after: ['hard'], leaves: AFTER_J },
  // Has to cost about as much as щ: with more, "shirt" becomes "щёрт"; with less, "show" can become "шёу" for its rare letter.
  { text: 'ё', sounds: 'ɵ', after: ['hard'], penalty: 0.15 },

  // At a word start and after a vowel these letters begin with j; after a consonant ь restores it.
  ...['j ɛ', 'j e'].map((sounds): Grapheme => ({ text: 'е', sounds, after: APART })),
  // As in "Yale".
  { text: 'ей', sounds: 'j e j', after: APART, leaves: AFTER_J },
  { text: 'ё', sounds: 'j o̞', after: APART },
  { text: 'ю', sounds: 'j u', after: APART },
  { text: 'я', sounds: 'j a', after: APART },
  { text: 'я', sounds: 'j ə', after: APART, unstressed: true },
  // As in the German "neue" and "jünger".
  { text: 'е', sounds: 'j ɘ', after: APART, unstressed: true, penalty: 0.1 },
  { text: 'ю', sounds: 'j y', after: APART, penalty: 0.15 },
  // An и does as well for a whole i after ц and the like, and is the usual one: "национальный".
  ...['j ɛ', 'j e'].map((sounds): Grapheme => ({ text: 'ье', sounds, after: ANY_CONSONANT, unusual: 1 })),
  { text: 'ьё', sounds: 'j o̞', after: ANY_CONSONANT, unusual: 1 },
  { text: 'ью', sounds: 'j u', after: ANY_CONSONANT, unusual: 1 },
  { text: 'ья', sounds: 'j a', after: ANY_CONSONANT, except: ['de'], unusual: 1 },
  // In German, it should not win for its rare letters where there is a whole i, as in "wir" and "passiert".
  { text: 'ья', sounds: 'j a', after: ANY_CONSONANT, only: ['de'], penalty: 0.1 },
  { text: 'ья', sounds: 'j ə', after: ANY_CONSONANT, unstressed: true },
];

/** As in "Ярвинен" and "Йювяскюля". */
const FINNISH_A: Grapheme[] = [{ text: 'я', sounds: 'æ', after: PAIRED, penalty: 0.04 }, { text: 'я', sounds: 'j æ', after: APART, penalty: 0.04 }];

/** As in "Кошице". */
const SLAVIC_E: Grapheme[] = [{ text: 'е', sounds: 'e', after: ['hard'] }];

/** As in "Семаранг". */
const MALAY_SCHWA: Grapheme[] = [{ text: 'е', sounds: 'ə', after: [...PAIRED, 'soft', 'hard'], penalty: 0.1 }, { text: 'э', sounds: 'ə', after: APART, penalty: 0.1 }];

const NORDIC: Grapheme[] = [
  // As in "Шёвде", where a ч would only be there for its vowel.
  { text: 'ё', sounds: 'ø', after: ['hard', 'soft'], penalty: 0.1 }, { text: 'у', sounds: 'ʉ̞', after: ['hard'], penalty: 0.15 },
  // A short one as well: "Трёнделаг", "Стрёмстад".
  { text: 'ё', sounds: 'œ', after: [...PAIRED, 'hard', 'soft'], penalty: 0.1 },
  // As in "Бьёрн", "Йёнчёпинг" and "Истад".
  { text: 'ьё', sounds: 'j œ', after: PAIRED, penalty: 0.1 }, { text: 'ё', sounds: 'j œ', after: APART, penalty: 0.1 }, { text: 'и', sounds: 'ʏ', after: ['start'], penalty: 0.15, leaves: AFTER_I },
];

export const cyrillicRussian: ScriptPack = {
  lang: 'ru-Cyrl',
  follows: ALL_LETTERS,
  // The place in a word decides where й and э stand.
  favoured: 'чшщцыьюяё',
  // As in "де Голль" and "Рено".
  additions: {
    ...SPANISH_Z, pl: POLISH_L, id: [...MALAY_SCHWA, ...MALAY_W.map((one): Grapheme => (one.text === 'в' ? { ...one, leaves: 'hard' } : one)), ...SLAVIC_E], hr: SLAVIC_E, mk: SLAVIC_E, sk: SLAVIC_E, sr: SLAVIC_E, bg: [{ text: 'ы', sounds: 'ɤ', after: [...APART, ...PAIRED] }], fi: FINNISH_A, uk: UKRAINIAN, ru: [{ text: 'щ', sounds: 'ɕ' }],
    no: [...NORDIC, { text: 'ьё', sounds: 'j ø', after: PAIRED, penalty: 0.1 }, { text: 'ё', sounds: 'j ø', after: APART, penalty: 0.1 }],
    sv: NORDIC,
    // As in "Бэсеску".
    ro: [{ text: 'э', sounds: 'ə', after: [...APART, ...PAIRED, 'soft', 'hard'], penalty: 0.1 }],
    fr: [{ text: 'е', sounds: 'ə', after: [...PAIRED, 'soft', 'hard'], penalty: 0.1 }],
  },
  graphemes: graphemes.flatMap((one) => (one.text.startsWith('э') && one.after?.includes(AFTER_J)
    ? [{ ...one, notAfter: [AFTER_J, AFTER_I] }, { ...one, after: [AFTER_J, AFTER_I], penalty: (one.penalty ?? 0) + 0.2 }]
    : [one])),
};
