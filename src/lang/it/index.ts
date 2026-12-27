import { commonRules } from '../common.ts';

/** Articles and other short words that lose their vowel in front of another one. */
const HEADS: Readonly<Record<string, string>> = {
  "l'": 'l', "un'": 'u n', "d'": 'd', "c'": 'tʃ', "s'": 's', "m'": 'm', "t'": 't', "v'": 'v', "n'": 'n', "gl'": 'ʎ', "dell'": 'd e lː',
  "all'": 'a lː', "nell'": 'n e lː', "dall'": 'd a lː', "sull'": 's u lː', "coll'": 'k o lː', "quell'": 'k w e lː', "quest'": 'k w e s t',
  "bell'": 'b ɛ lː', "sant'": 's a n t', "anch'": 'a ŋ k', "cos'": 'k ɔ z', "dov'": 'd o v', "com'": 'k o m', "quand'": 'k w a n d',
  "tutt'": 't u tː', "mezz'": 'm ɛ dzː', "senz'": 's ɛ n ts', "nient'": 'n j ɛ n t', "qualcos'": 'k w a l k ɔ z', "buon'": 'b w ɔ n',
  "nessun'": 'n e sː u n', "ciascun'": 'tʃ a s k u n', "vent'": 'v e n t', "trent'": 't r e n t', "ch'": 'k', "grand'": 'ɡ r a n d',
};

export const italian = commonRules({ letters: 'A-Za-zÀÈÉÌÍÒÓÙÚàèéìíòóùú', shortened: 'art cap ecc fig no op pag prof sig ott nov dic gen mar apr lug ago set', heads: HEADS });
