import type { Grapheme, Position, ScriptPack } from '../script-pack.ts';

const HARD: Position[] = ['start', 'vowel'];
const SOFT: Position[] = ['consonant'];

// и, е, ё, ю and я soften the consonant before them, which changes its sound a little.
const SOFTENING = 0.05;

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
  { text: 'ш', sounds: 'ʂ' },
  { text: 'ж', sounds: 'ʐ' },
  { text: 'х', sounds: 'x' },
  { text: 'ц', sounds: 't͡ s' },
  { text: 'ч', sounds: 't͡ ɕ' },
  { text: 'м', sounds: 'm' },
  { text: 'н', sounds: 'n' },
  { text: 'л', sounds: 'l' },
  { text: 'р', sounds: 'r' },
  { text: 'й', sounds: 'j' },
  // Russian has no ŋ, but readers know these spellings from loanwords such as "банк" and "митинг".
  { text: 'нк', sounds: 'ŋ k', penalty: 0.1 },
  { text: 'нг', sounds: 'ŋ ɡ', penalty: 0.1 },
  { text: 'нг', sounds: 'ŋ', penalty: 0.2 },

  { text: 'а', sounds: 'a' },
  { text: 'а', sounds: 'ə', unstressed: true },
  { text: 'э', sounds: 'ɛ' },
  { text: 'эй', sounds: 'e j' },
  { text: 'ы', sounds: 'ɨ', after: SOFT },
  { text: 'о', sounds: 'o' },
  { text: 'у', sounds: 'u' },
  { text: 'и', sounds: 'i', after: HARD },
  { text: 'и', sounds: 'i', after: SOFT, penalty: SOFTENING },
  { text: 'е', sounds: 'e', after: SOFT, penalty: SOFTENING },
  { text: 'ё', sounds: 'ɵ', after: SOFT, penalty: SOFTENING },
  { text: 'ю', sounds: 'u', after: SOFT, penalty: SOFTENING },
  { text: 'я', sounds: 'a', after: SOFT, penalty: SOFTENING },

  // At a word start and after a vowel these letters begin with j; after a consonant ь restores it.
  { text: 'е', sounds: 'j ɛ', after: HARD },
  { text: 'ё', sounds: 'j o', after: HARD },
  { text: 'ю', sounds: 'j u', after: HARD },
  { text: 'я', sounds: 'j a', after: HARD },
  { text: 'я', sounds: 'j ə', after: HARD, unstressed: true },
  { text: 'ье', sounds: 'j ɛ', after: SOFT },
  { text: 'ьё', sounds: 'j o', after: SOFT },
  { text: 'ью', sounds: 'j u', after: SOFT },
  { text: 'ья', sounds: 'j a', after: SOFT },
  { text: 'ья', sounds: 'j ə', after: SOFT, unstressed: true },
];

export const cyrillicRussian: ScriptPack = {
  id: 'cyrl-ru',
  lang: 'ru-Cyrl',
  name: 'Cyrillic (Russian)',
  graphemes,
};
