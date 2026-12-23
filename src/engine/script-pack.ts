/** How closely a spelling matches a sound: 0 same, 1 close, 2 rough, 3 stand-in for a missing sound. */
export type Fit = 0 | 1 | 2 | 3;

/** What precedes a phoneme: the word start, a consonant or a vowel. */
export type Position = 'start' | 'consonant' | 'vowel';

export interface Rule {
  /** One or more phonemes without stress marks, separated by spaces. */
  from: string;
  to: string;
  fit: Fit;
  /** Positions the rule is limited to; without it the rule applies everywhere. */
  after?: Position[];
}

export interface ScriptPack {
  id: string;
  /** BCP 47 tag, so that browsers pick a fitting font and letter shapes. */
  lang: string;
  name: string;
  rules: Rule[];
}
