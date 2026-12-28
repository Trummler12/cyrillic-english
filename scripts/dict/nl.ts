import { fromWiktionary } from './from-wiktionary.ts';
import { reader } from './spelling.ts';
import type { Dictionaries } from './sources.ts';

const at = (pattern: string): RegExp => new RegExp(pattern);
/** A single consonant and a vowel: the syllable before them is open, so that its vowel is a long one. */
const OPEN = '(?=[bcdfghjklmnpqrstvwz]ˈ?[aeiouyéë]|$)';

const letters = reader([
  // Prefixes and endings. An e after the stressed syllable is hardly heard.
  [/(?<=^[bghv]?)e(?=.+ˈ)(?=[nr][^e]|[^aeiouyˈ]+ˈ)/, 'ə'], [/(?<=ˈ[aeiouyéë].*[^aeiouˈ])e(?![eiu])/, 'ə'], [/isch(?=e?$)/, 'i s'], [/(?<=l)ij(?=k(?:e|en|er|ere|s|st|ste|heid)?$)/, 'ə'], [/i(?=g(?:e|en|er|ere|s|st|ste|heid)?$)/, 'ə'],
  [/tie(?=s?$)/, 't s i'], [/t(?=ˈion)/, 't ʃ'], [/i(?=ˈon)/, 'j'],
  // Vowels of several letters.
  [/aai/, 'aː j'], [/ooi/, 'oː j'], [/oei/, 'u j'], [/eeuw/, 'eː w'], [/ieuw/, 'i w'], [/uw(?![aeiou])/, 'y w'], [/ij|ei/, 'ɛ j'], [/ui/, 'œ j'], [/[oa]uw?/, 'ɑ w'],
  [/oe/, 'u'], [/ie/, 'i'], [/eu/, 'øː'], [/aa/, 'aː'], [/ee|éé|é/, 'eː'], [/oo/, 'oː'], [/uu/, 'y'],
  [at(`a${OPEN}`), 'aː'], [at(`e${OPEN}`), 'eː'], [at(`i${OPEN}|y`), 'i'], [at(`o${OPEN}`), 'oː'], [at(`u${OPEN}`), 'y'], [/ë/, 'ə'], [/ï/, 'i'], [/ö/, 'oː'], [/ü/, 'y'], [/è|ê/, 'ɛ'],
  [/a/, 'ɑ'], [/e/, 'ɛ'], [/i(?=[aeo])/, 'i'], [/i/, 'ɪ'], [/o/, 'ɔ'], [/u/, 'ʏ'],
  // Consonants.
  [/sch(?=ˈ?[aeiouyr])/, 's x'], [/sch/, 's'], [/chts?$/, 'x t'], [/ch|gg|g(?!$)(?<!ng)/, 'x'], [/ng(?=[^aou]|$)/, 'ŋ'], [/n(?=k)/, 'ŋ'], [/g/, 'x'], [/sj/, 'ʃ'],
  [/bb/, 'b'], [/dd/, 'd'], [/ff|ph/, 'f'], [/kk|ck|c?k/, 'k'], [/ll?/, 'l'], [/mm?/, 'm'], [/nn?/, 'n'], [/pp?/, 'p'], [/^rh|rr?/, 'r'], [/ss?/, 's'], [/dt|tt?h?/, 't'],
  [/b(?=[st]?$)/, 'p'], [/d(?=s?$)/, 't'], [/b/, 'b'], [/d/, 'd'], [/f/, 'f'], [/[vw]/, 'v'], [/zz?/, 'z'], [/h/, 'h'], [/j/, 'j'],
  [/c(?=[eiy])|ç/, 's'], [/c/, 'k'], [/qu/, 'k v'], [/q/, 'k'], [/x/, 'k s'], [/ˈ/, 'ˈ'],
]);

/** The first syllable has the stress, except for prefixes. Endings from other languages take it. */
function read(form: string): string | null {
  // Not "beter" and "geven".
  const start = /^(?:be|ge|ver|ont|her|er)(?=[^aeiouy]*(?:[aiouyé]|e(?![nrl]?$)))/.exec(form)?.[0].length ?? 0;
  const vowels = [...form.matchAll(/aai|ooi|oei|eeu|ieu|[aeiou]+|ij|y|[éëïöüèê]/g)].filter(({ index }) => index >= start);
  const foreign = /(?:[aiuo]c?tie|teit|eel|eur|iek|ist|ent|ant|aal|air|age|on(?<=tion)|eren(?<![ds][t]?eren))(?:s|en)?$/.exec(form);
  const stressed = vowels.find(({ index }) => foreign && index >= foreign.index) ?? vowels[0];
  return stressed ? letters(form.slice(0, stressed.index) + 'ˈ' + form.slice(stressed.index)) : null;
}

const USUAL: Readonly<Record<string, string>> = {
  een: 'ə n', het: 'h ə t', ik: 'ɪ k', jij: 'j ɛ j', zij: 'z ɛ j', wij: 'v ɛ j', mij: 'm ɛ j', niet: 'n i t',
  // Not the rarer readings, many of them from English.
  doet: 'd u t', band: 'b ɑ n t', ramp: 'r ɑ m p', stand: 's t ɑ n t', slang: 's l ɑ ŋ', plant: 'p l ɑ n t', boom: 'b oː m', regent: 'r ə x ˈɛ n t', luxe: 'l ˈy k s ə', appel: 'ˈɑ p ə l', blanken: 'b l ˈɑ ŋ k ə n', handelen: 'h ˈɑ n d ə l ə n',
  passen: 'p ˈɑ s ə n', raven: 'r ˈaː v ə n', look: 'l oː k', ban: 'b ɑ n', file: 'f ˈi l ə', record: 'r ə k ˈoː r', kartel: 'k ɑ r t ˈɛ l', achterlijk: 'ˈɑ x t ə r l ə k', tablet: 't ˈɛ b l ə t', oh: 'oː', mr: 'm ə n ˈeː r', dr: 'd ˈɔ k t ə r',
};

export const dutch = (): Promise<Dictionaries> => fromWiktionary({
  language: 'Dutch',
  code: 'nl',
  letters: /^[a-zéëïöüèêç]+$/,
  dialects: { 'nl-nl': (tags) => (tags.length === 0 ? 0.5 : /Belgium|Southern|Suriname|Limburg|Brabant|North|informal|colloquial|dated|uncommon|Guelders|Leiden/.test(tags.join()) ? null : 1) },
  changes: [[/ɣ/g, 'x'], [/ɦ/g, 'h'], [/yː/g, 'y'], [/eɪ\u032f/g, 'eː'], [/oʊ\u032f/g, 'oː'], [/œy\u032f/g, 'œi\u032f']],
  read,
  usual: USUAL,
});
