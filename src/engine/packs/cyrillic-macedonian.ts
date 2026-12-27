import type { ScriptPack } from '../script-pack.ts';
import { SOUTH_SLAVIC } from './cyrillic-serbian.ts';

export const cyrillicMacedonian: ScriptPack = {
  lang: 'mk-Cyrl',
  graphemes: [
    ...SOUTH_SLAVIC,
    { text: 'ш', sounds: 'ʃ' },
    { text: 'ж', sounds: 'ʒ' },
    { text: 'ч', sounds: 't͡ ʃ' },
    { text: 'џ', sounds: 'd͡ ʒ' },
    { text: 'ѕ', sounds: 'd͡ z' },
    // Made where j is. For the sounds of "tune" and "due" in British, тј and дј are more usual.
    { text: 'ќ', sounds: 't j', strict: true, penalty: 0.15 },
    { text: 'ѓ', sounds: 'd j', strict: true, penalty: 0.15 },
  ],
};
