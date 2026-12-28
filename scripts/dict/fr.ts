import { fromWiktionary } from './from-wiktionary.ts';
import { reader } from './spelling.ts';
import type { Dictionaries } from './sources.ts';

const ANY = 'aeiouyàâäéèêëîïôöùûüœæ';
const VOWEL = `(?=[${ANY}])`;
const FRONT = '(?=[eiyéèêëîï])';
/** The n of "bon" belongs to the vowel, but not the one of "bonne" and "bonus". */
const NASAL = `(?![${ANY}hnm])`;
const at = (pattern: string): RegExp => new RegExp(pattern);

const letters = reader([
  // Endings.
  [/aient$/, 'ɛ'], [/(?<=m)ent$/, 'ɑ̃'], [/ent$/, ''], [/er$|ez$/, 'e'], [/ets?$/, 'ɛ'],
  [at(`(?<=[${ANY}].*)es?$`), ''], [/^ex(?=h?[aeiouéè])/, 'ɛ ɡ z'],
  [at(`(?<=[${ANY}])[stdxzp]+$`), ''], [/(?<=[nmr])[stdgpbcx]+$/, ''], [/(?<=[lcf])s$/, ''], [/ct$/, 'k t'],
  // Vowels of several letters.
  [at(`(?:eau|au)x?$|eau|au`), 'o'], [/oeu|œu|eu(?=[rlfv]|il|ble|ple|ne)/, 'œ'], [/œ(?=il)/, 'œ'], [/eu|eû/, 'ø'], [/o[uùû](?=ill)/, 'u'], [at(`ou${VOWEL}(?!e(?:s|nt)?$)`), 'w'], [/o[uùû]/, 'u'],
  [at(`oin${NASAL}`), 'w ɛ̃'], [/oy(?=[aeiouéè])/, 'w a j'], [/oi|oî|oy/, 'w a'],
  [at(`(?:ain|aim|ein|eim)${NASAL}`), 'ɛ̃'], [/aill?(?=e|$|l)|ail(?=$)/, 'a j'], [/ay(?=[aeiouéè])/, 'ɛ j'], [/ueil/, 'œ j'], [/eill?(?=e|$)|eil(?=l)/, 'ɛ j'], [/ai$/, 'e'], [/ai|aî|ei|ay|ey/, 'ɛ'],
  [at(`ien${NASAL}`), 'j ɛ̃'], [at(`(?<=é)en${NASAL}`), 'ɛ̃'], [at(`(?:an|am|en|em|aon|ean)${NASAL}`), 'ɑ̃'], [at(`(?:in|im|în|yn|ym)${NASAL}`), 'ɛ̃'], [at(`(?:on|om)${NASAL}`), 'ɔ̃'], [at(`(?:un|um)${NASAL}`), 'œ̃'],
  [/(?<=^[mv]|tranqu)ill/, 'i l'], [/(?<=[gq])uill/, 'i j'], [/ill(?=[aeiouéè])/, 'i j'],
  // e.
  [/é/, 'e'], [/[èêë]|e(?=x)/, 'ɛ'], [/e(?=[^aeiouyàâéèêîôûrl][rl][aeiouéèêy])/, 'ə'], [/e(?=([bcdfglmnprstz])\1|[xl]?[cdfglmnprstvxz][bcdfgjklmnpqrstv]|[lrcfm]$)/, 'ɛ'],
  [/(?<=[aeiouéèêâôûî][^aeiouéèê])e(?=[^aeiouéèêh][aeiouéèêâôûî])/, ''], [/(?<=[g])e(?=[aoâôu])/, ''], [/e/, 'ə'],
  // Other vowels.
  [/^y(?=[aeiouéè])|(?<=[aeiouéè])[yï](?=[aeiouéè])/, 'j'], [/(?<![bcdfgptv][lr])i(?=[aeoéèêâô](?!s?$|nt$))/, 'j'], [/[iîïy]/, 'i'],
  [/u(?=e(?:s|nt)?$)/, 'y'], [/(?<![bcdfgptv][lr])(?<![gq])u(?=[iîéèeao])/, 'ɥ'], [/[uûùü]/, 'y'], [/[aàâ]/, 'a'], [/[oô](?=$|s[eé]|ts?$)|ô|(?<=[^aeiou])o(?=s?$)/, 'o'], [/o/, 'ɔ'], [/œ/, 'œ'], [/æ/, 'e'],
  // Consonants.
  [/ph/, 'f'], [/sch|sh|ch/, 'ʃ'], [/th/, 't'], [/gn/, 'ɲ'], [at(`gu${FRONT}`), 'ɡ'], [at(`gg?${FRONT}|j`), 'ʒ'], [/gg?/, 'ɡ'],
  [/qu|q/, 'k'], [at(`cc${FRONT}`), 'k s'], [at(`s?c${FRONT}|ç`), 's'], [/cc?|ck|k/, 'k'], [/x/, 'k s'],
  [/ti(?=on|el|eux|aire)(?<!sti)/, 's j'], [/ss/, 's'], [at(`(?<=[${ANY}])s${VOWEL}|z`), 'z'], [/s/, 's'],
  [/rr?h?/, 'ʁ'], [/h/, ''], [/w|v/, 'v'], [/ll?/, 'l'], [/mm?/, 'm'], [/nn?/, 'n'], [/pp?/, 'p'], [/tt?/, 't'], [/bb?/, 'b'], [/dd?/, 'd'], [/ff?/, 'f'], [/'/, ''],
]);

/** French words are always stressed at the end, but never on a schwa if there is another vowel. */
export function stressed(phonemes: string): string {
  const all = phonemes.replaceAll(/[ˈˌ]/g, '').split(' ');
  const vowel = (one: string): boolean => /^[aeiouyɛɔøœɑ]/.test(one);
  const last = all.findLastIndex(vowel);
  const at = last < 0 ? all.lastIndexOf('ə') : last;
  return all.map((one, i) => (i === at ? `ˈ${one}` : one)).join(' ');
}

/**
 * Forms of rare verbs that are written like common nouns: "éditer" and "éditions". "Étions" keeps its sound.
 */
const isRareVerb = (word: string, phonemes: string): boolean => /(?:[aeiouc]|en|p)tions$/.test(word) && phonemes.endsWith('t j ɔ̃');

const USUAL: Readonly<Record<string, string>> = {
  mme: 'm a d a m', mlle: 'm a d m w a z ɛ l', dr: 'd ɔ k t œ ʁ', mr: 'm ə s j ø', sent: 's ɑ̃', ca: 's a',
  // The names, which are more frequent than the trousers and the like.
  jean: 'ʒ ɑ̃', eve: 'ɛ v', fiers: 'f j ɛ ʁ', décadent: 'd e k a d ɑ̃',
  // The short words around a noun or verb, as they are said without a following vowel.
  de: 'd ə', que: 'k ə', les: 'l e', des: 'd e', ces: 's e', mes: 'm e', tes: 't e', ses: 's e', est: 'ɛ', es: 'ɛ', as: 'a', dans: 'd ɑ̃',
  // Both are common, and the sentence would have to tell.
  tous: 't ˈu|t ˈu s', plus: 'p l ˈy|p l ˈy s',
  peut: 'p ø', fils: 'f i s', super: 's y p ɛ ʁ', hier: 'j ɛ ʁ', ben: 'b ɛ̃', porter: 'p ɔ ʁ t e', camp: 'k ɑ̃', cacher: 'k a ʃ e', sol: 's ɔ l', fier: 'f j ɛ ʁ', ha: 'a',
  bus: 'b y s', chat: 'ʃ a', date: 'd a t', cent: 's ɑ̃', supporter: 's y p ɔ ʁ t e', heu: 'ø', choc: 'ʃ ɔ k', chut: 'ʃ y t', convient: 'k ɔ̃ v j ɛ̃', hélas: 'e l a s',
  rit: 'ʁ i', oignons: 'ɔ ɲ ɔ̃', jet: 'ʒ ɛ', mail: 'm ɛ l', ras: 'ʁ a', pointer: 'p w ɛ̃ t e', reporter: 'ʁ ə p ɔ ʁ t e', ranger: 'ʁ ɑ̃ ʒ e', envoye: 'ɑ̃ v w a', audit: 'o d i t', transit: 't ʁ ɑ̃ z i t',
  // Not the forms of "présider", "parer" and the like.
  président: 'p ʁ e z i d ɑ̃', content: 'k ɔ̃ t ɑ̃', violent: 'v j ɔ l ɑ̃', excellent: 'ɛ k s ɛ l ɑ̃', évident: 'e v i d ɑ̃', parent: 'p a ʁ ɑ̃', couvent: 'k u v ɑ̃', résident: 'ʁ e z i d ɑ̃',
  négligent: 'n e ɡ l i ʒ ɑ̃', influent: 'ɛ̃ f l y ɑ̃', affluent: 'a f l y ɑ̃', divergent: 'd i v ɛ ʁ ʒ ɑ̃', émergent: 'e m ɛ ʁ ʒ ɑ̃', confluent: 'k ɔ̃ f l y ɑ̃',
  bis: 'b i s', came: 'k a m', lacs: 'l a k', pot: 'p o', las: 'l a', croc: 'k ʁ o', zinc: 'z ɛ̃ ɡ', petit: 'p ə t i', petite: 'p ə t i t', petits: 'p ə t i', petites: 'p ə t i t',
};

export const french = (): Promise<Dictionaries> => fromWiktionary({
  language: 'French',
  code: 'fr',
  letters: /^[a-zàâäéèêëîïôöùûüçœæ]+(?:'[a-zàâäéèêëîïôöùûüçœæ]+)?$/,
  dialects: { 'fr-fr': (tags, ipa) => (/‿[\]/]?$/.test(ipa) ? 5 : tags.length === 0 ? 0.5 : tags.some((tag) => /France|Paris|Europe|usually/.test(tag)) ? 1 : null) },
  changes: [[/\(ə\)/g, ''], [/ː/g, ''], [/ɑ(?!\u0303)/g, 'a'], [/ɾ|r/g, 'ʁ']],
  // Wiktionary has the last e of "prendre", but not the one of "entre".
  finish: (phonemes, word) => (isRareVerb(word, phonemes) ? null : stressed(phonemes.replace(/(?<=[aeiouyɛɔøœɑ].*) ə$/, ''))),
  // Abbreviations are spelled out or stand for a whole word.
  read: (form) => (/[aeiouyàâäéèêëîïôöùûüœæ]/.test(form) ? letters(form) : null),
  // The s of a plural is silent, but "parlais" is not "parlai".
  soundsLike: (word) => (/[^s]s$/.test(word) && !/ais$/.test(word) ? word.slice(0, -1) : null),
  usual: Object.fromEntries(Object.entries(USUAL).map(([word, all]) => [word, all.split('|').map(stressed).join('|')])),
});
