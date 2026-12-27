import type { Grapheme, Position, ScriptPack } from '../script-pack.ts';

const APART: Position[] = ['start', 'vowel'];
/** After й, the letters ю and я stand for it and the vowel together. */
const AFTER_J: Position = 'soft';
const CONSONANT: Position[] = ['consonant'];

const graphemes: Grapheme[] = [
  { text: 'п', sounds: 'p' },
  { text: 'б', sounds: 'b' },
  { text: 'т', sounds: 't' },
  { text: 'д', sounds: 'd' },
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
  { text: 'ъ', sounds: 'ɤ', notAfter: ['vowel', AFTER_J], notAtEnd: true },
  // No loanword ends in ъ: "сода".
  { text: 'а', sounds: 'ə', notAfter: [AFTER_J], atEnd: true, penalty: 0.15 },

  // An English w is у, as in "уикенд" and "шоу".
  { text: 'у', sounds: 'w' },
  { text: 'у', sounds: 'w u', penalty: 0.08 },

  { text: 'й', sounds: 'j', after: ['vowel'], leaves: AFTER_J },
  { text: 'ю', sounds: 'j u' },
  { text: 'я', sounds: 'j a' },
  { text: 'я', sounds: 'j ə', penalty: 0.15 },
  { text: 'йо', sounds: 'j ɔ', after: APART },
  // ь is only written before о.
  { text: 'ьо', sounds: 'j ɔ', after: CONSONANT },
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
  graphemes,
};
