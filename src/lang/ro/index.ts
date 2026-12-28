import type { Dictionary } from '../dictionary.ts';
import { commonRules } from '../common.ts';

const HOOKS: Readonly<Record<string, string>> = { ș: 'ş', ț: 'ţ', ş: 'ș', ţ: 'ț' };
/** The same word with the other hook below s and t. Texts have either, and the dictionary often only one of them. */
const otherHook = (word: string): string => word.replaceAll(/[șțşţ]/g, (letter) => HOOKS[letter]!);

export const romanian = {
  ...commonRules({ letters: 'A-Za-zĂÂÎȘȚŞŢăâîșțşţ', shortened: 'adj alin art aprox av bd bl cap cca cf cm dl dna dr ed engl etc ex fig fr gen ian ing jud kg km lat lb m max min mil mld nr nt ob op pag pl prof sec sf str tel ur vol' }),
  compound: (dict: Dictionary, word: string): string[] | null => dict.get(otherHook(word))?.split('|') ?? null,
};
