import { ENGLISH_TH, type Grapheme, MALAY_W, POLISH_L, type Position, type ScriptPack, SPANISH_Z, UKRAINIAN } from '../script-pack.ts';

const APART: Position[] = ['start', 'vowel'];
/** After й, the letters ю and я stand for it and the vowel together. */
const AFTER_J: Position = 'soft';
const CONSONANT: Position[] = ['consonant'];

const graphemes: Grapheme[] = [
  // е softens a consonant without any sign, and ь stands before о.
  ...['ʲ ɛ', 'ʲ e'].map((sounds): Grapheme => ({ text: 'е', sounds, after: CONSONANT })),
  ...['ʲ ɔ', 'ʲ o', 'ʝ ɔ', 'ʝ o'].map((sounds): Grapheme => ({ text: 'ьо', sounds, after: CONSONANT })),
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
  { text: 'ш', sounds: 'ʃ' },
  { text: 'ж', sounds: 'ʒ' },
  // Two sounds, unlike the Russian one.
  { text: 'щ', sounds: 'ʃ t' },
  { text: 'х', sounds: 'x' },
  { text: 'ц', sounds: 't͡ s' },
  { text: 'дз', sounds: 'd͡ z' },
  { text: 'ч', sounds: 't͡ ʃ' },
  { text: 'дж', sounds: 'd͡ ʒ' },
  { text: 'м', sounds: 'm' },
  { text: 'н', sounds: 'n' },
  { text: 'л', sounds: 'l' },
  { text: 'р', sounds: 'r' },
  // As in "банк" and "паркинг".
  { text: 'нк', sounds: 'ŋ k', penalty: 0.1 },
  { text: 'нг', sounds: 'ŋ ɡ', penalty: 0.1 },
  { text: 'нг', sounds: 'ŋ', penalty: 0.2 },

  { text: 'а', sounds: 'a', notAfter: [AFTER_J] },
  { text: 'е', sounds: 'ɛ' },
  { text: 'и', sounds: 'i' },
  { text: 'о', sounds: 'ɔ' },
  { text: 'у', sounds: 'u', notAfter: [AFTER_J] },
  // A full vowel, which also stands for the one of "club" and "surf": "клуб", but "пъб" and "сърф".
  // Names keep it after a vowel and й too: "Тауър", "Уърлд", "Райън".
  { text: 'ъ', sounds: 'ɤ', notAtEnd: true },
  { text: 'ъ', sounds: 'ɯ' },
  { text: 'и', sounds: 'ɨ' },
  // As in "уан" for "one".
  { text: 'уа', sounds: 'w ʌ', penalty: 0.1 },
  // No loanword ends in ъ: "сода".
  { text: 'а', sounds: 'ə', notAfter: [AFTER_J], atEnd: true, penalty: 0.15 },

  // An English w is у, as in "уикенд" and "шоу".
  { text: 'у', sounds: 'w', except: ['uk', 'id'] },
  { text: 'у', sounds: 'w u', penalty: 0.08 },

  { text: 'й', sounds: 'j', after: ['vowel'], leaves: AFTER_J },
  { text: 'ю', sounds: 'j u' },
  { text: 'я', sounds: 'j a' },
  // As in "Уилямс". Two vowels stay two: "сириъс".
  { text: 'я', sounds: 'j ə', after: CONSONANT, strict: true, penalty: 0.15 },
  { text: 'я', sounds: 'j ə', atEnd: true, strict: true, penalty: 0.15 },
  // As in "Йънг" for "Young".
  { text: 'йъ', sounds: 'j ɤ', after: APART, notAtEnd: true, strict: true },
  { text: 'йо', sounds: 'j ɔ', after: APART },
  // ь is only written before о.
  { text: 'ьо', sounds: 'j ɔ', after: CONSONANT, only: ['en'] },
  // As in "нация" and "милион".
  { text: 'ио', sounds: 'j ɔ', after: CONSONANT, except: ['en'], penalty: 0.05 },
  { text: 'йе', sounds: 'j ɛ', after: APART },
  { text: 'ие', sounds: 'j ɛ', after: CONSONANT, penalty: 0.05 },
  { text: 'йи', sounds: 'j i', after: APART },

  // For ü and ö, as in "Мюнхен" and "Кьолн".
  { text: 'ю', sounds: 'y', penalty: 0.15 },
  { text: 'ьо', sounds: 'ø', after: CONSONANT, penalty: 0.15 },
  { text: 'йо', sounds: 'ø', after: APART, penalty: 0.25 },
  // The British "no", which is no "нъу".
  { text: 'оу', sounds: 'ɞ w', penalty: 0.09 },
  // The weak e of German endings.
  { text: 'е', sounds: 'ɘ', penalty: 0.1 },
];

export const cyrillicBulgarian: ScriptPack = {
  lang: 'bg-Cyrl',
  follows: ['a', 'ar', 'a$', 'e', 'i', 'ir', 'i$', 'or'],
  // As in "Льо Монд" and "дьо Гол".
  additions: { ...SPANISH_Z, pl: POLISH_L, id: MALAY_W, fi: [{ text: 'я', sounds: 'æ', after: CONSONANT, penalty: 0.04 }, { text: 'я', sounds: 'j æ', penalty: 0.04 }], uk: UKRAINIAN, fr: [{ text: 'ьо', sounds: 'ə', after: CONSONANT, atEnd: true, penalty: 0.1 }] },
  doubled: 'none',
  graphemes,
};
