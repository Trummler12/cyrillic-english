import { commonRules } from '../common.ts';

/** Short words that lose their vowel in front of another one. */
const HEADS: Readonly<Record<string, string>> = {
  "l'": 'l', "j'": 'ʒ', "d'": 'd', "c'": 's', "ç'": 's', "s'": 's', "m'": 'm', "t'": 't', "n'": 'n', "qu'": 'k', "jusqu'": 'ʒ y s k', "lorsqu'": 'l ɔ ʁ s k',
  "puisqu'": 'p ɥ i s k', "quoiqu'": 'k w a k', "quelqu'": 'k ɛ l k', "presqu'": 'p ʁ ɛ s k',
};

export const french = commonRules({ letters: 'A-Za-zÀÂÄÇÉÈÊËÎÏÔÖÙÛÜŸŒÆàâäçéèêëîïôöùûüÿœæ', shortened: 'art av chap éd env fig hab janv févr juill sept oct nov déc p pp vol', heads: HEADS });
