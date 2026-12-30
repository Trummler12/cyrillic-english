import type { ScriptPack } from '../script-pack.ts';
import { letters, softLetters, softWith, zAs } from './latin.ts';
import { czechoslovak, long, short } from './latin-czech.ts';

export const latinSlovak: ScriptPack = {
  lang: 'sk-Latn',
  follows: ['a$'],
  // The place in a word decides between the letters that sound alike.
  distinct: true,
  doubled: 'none',
  example: 'ľôž',
  additions: { es: zAs('s') },
  graphemes: [
    ...czechoslovak,
    ...softLetters({ l: 'ľ' }),
    // Soft before an e or i without a mark: "deti", "nič", "ulica".
    ...(['t', 'd', 'n', 'l'] as const).flatMap((sound) => [
      ...softWith(sound, `${sound}e`, 'ɛ'), ...softWith(sound, `${sound}i`, 'i').map(short), ...softWith(sound, `${sound}í`, 'i').map(long),
    ]),
    // As in "piatok" and "viem", but "projekt".
    ...letters({ ia: 'j a', ie: 'j ɛ', iu: 'j u' }, { after: ['consonant', '~labial'] }),
    // As in "stôl".
    ...letters({ ô: 'w ɔ' }, { after: ['consonant', '~labial', 'hard'] }),
  ],
};
