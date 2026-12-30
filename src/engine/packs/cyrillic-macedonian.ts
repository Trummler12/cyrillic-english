import { ALL_LETTERS, type Grapheme, MALAY_W, POLISH_L, type ScriptPack, SPANISH_Z, UKRAINIAN } from '../script-pack.ts';
import { beforeI, BULGARIAN_A, southSlavic } from './cyrillic-serbian.ts';

/** Serbian and Croatian names keep their letters: "Петровиќ", "Ѓоковиќ". */
const NEIGHBOURS: Grapheme[] = [{ text: 'ќ', sounds: 't͡ ɕ' }, { text: 'ѓ', sounds: 'd͡ ʑ' }, ...beforeI({ њ: 'ɲ', љ: 'ʎ' })];

export const cyrillicMacedonian: ScriptPack = {
  lang: 'mk-Cyrl',
  follows: ALL_LETTERS,
  additions: { ...SPANISH_Z, bg: BULGARIAN_A, pl: POLISH_L, id: MALAY_W, ro: [{ text: 'а', sounds: 'ə', penalty: 0.1 }], uk: UKRAINIAN, hr: NEIGHBOURS, sr: NEIGHBOURS, mk: beforeI({ ќ: 'c', ѓ: 'ɟ', њ: 'ɲ', љ: 'ʎ' }) },
  doubled: 'none',
  graphemes: [
    // "Хигиена" and "триумф", where Serbian has "хигијена" and "тријумф".
    ...southSlavic('е', 'у'),
    { text: 'ш', sounds: 'ʃ' },
    { text: 'ж', sounds: 'ʒ' },
    { text: 'ч', sounds: 't͡ ʃ' },
    { text: 'џ', sounds: 'd͡ ʒ' },
    { text: 'ѕ', sounds: 'd͡ z' },
    // Made where j is. For the sounds of "tune" and "due" in British, тј and дј are more usual.
    { text: 'ќ', sounds: 't j', strict: true, penalty: 0.15 },
    { text: 'ѓ', sounds: 'd j', strict: true, penalty: 0.15 },
    { text: 'ќ', sounds: 'c' },
    { text: 'ќ', sounds: 't ʝ', leaves: 'consonant' },
    { text: 'ѓ', sounds: 'd ʝ', leaves: 'consonant' },
    { text: 'ѓ', sounds: 'ɟ' },
  ],
};
