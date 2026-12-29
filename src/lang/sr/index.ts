import type { Dictionary } from '../dictionary.ts';
import { commonRules } from '../common.ts';
import type { LanguageRules } from '../rules.ts';
import { STRESS_MARK } from '../words.ts';
import { ABBREVIATIONS, read } from './read.ts';

/** Shorter ones that the dictionary lacks are mostly abbreviations. */
const SHORTEST = 4;

export const serbian: LanguageRules = {
  ...commonRules({ letters: `А-ИК-ШЂЈЉЊЋЏа-ик-шђјљњћџ${STRESS_MARK}`, shortened: 'акад бр в гђа гђица г год грч др ђ енг енгл инж итал итд итсл ј км кв лат л м мин мил млн млрд мр нар нем н новј нпр о обл одн проф р рус с св сл слч ст стр тзв тј т ул фр х ч чл' }),
  // The spelling tells the sound of any word, so no list has to have them all.
  compound: (_dict: Dictionary, word: string): string[] | null => {
    const ipa = word.length >= SHORTEST && !ABBREVIATIONS.has(word) && /[аеиоур]/.test(word) ? read(word) : null;
    return ipa ? [ipa] : null;
  },
};
