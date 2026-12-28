import { commonRules } from '../common.ts';
import type { Dictionary } from '../dictionary.ts';

/** The letters that endings have. */
const SOUNDS: Readonly<Record<string, string>> = { a: 'a', e: 'e', ı: 'ɯ', i: 'i', u: 'u', ü: 'y', d: 'd', k: 'k', l: 'l', m: 'm', n: 'n', r: 'ɾ', s: 's', t: 't', y: 'j' };
const LONGEST_ENDING = 6;

/** Names have an apostrophe before their endings, "Ankara'dan", which keep the stress where it is. */
function withEnding(dict: Dictionary, word: string): string[] | null {
  const [name, ending, more] = word.split("'");
  const ipa = dict.get(name!);
  if (!ipa || !ending || more !== undefined || ending.length > LONGEST_ENDING || [...ending].some((letter) => !(letter in SOUNDS))) return null;
  return ipa.split('|').map((one) => `${one} ${[...ending].map((letter) => SOUNDS[letter]).join(' ')}`);
}

export const turkish = {
  ...commonRules({ letters: 'A-Za-zÇĞİÖŞÜÂÎÛçğıöşüâîû', shortened: 'age alm apt ar av bk bkz bnb böl cad çev doç dr fr hz ing kr lat mah mö ms no ör prof s sn sok st tel tl vb vd vs yy yay' }),
  compound: withEnding,
};
