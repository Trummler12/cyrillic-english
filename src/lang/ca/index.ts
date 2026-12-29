import { commonRules } from '../common.ts';

/** Articles and other short words that lose their vowel in front of another one. */
const HEADS: Readonly<Record<string, string>> = { "l'": 'l', "d'": 'd', "s'": 's', "m'": 'm', "t'": 't', "n'": 'n' };

export const catalan = commonRules({ letters: 'A-Za-zÀÇÈÉÍÏÒÓÚÜàçèéíïòóúü·', shortened: 'art av cap dr dra ed etc fig núm op pàg prof sr sra st sta vol', heads: HEADS });
