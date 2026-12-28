import { fromWiktionary } from './from-wiktionary.ts';
import { reader } from './spelling.ts';
import type { Dictionaries } from './sources.ts';

const at = (pattern: string): RegExp => new RegExp(pattern);
const FRONT = '(?=ˈ?[eiéêíẽ])';
const VOWEL = '(?=ˈ?[aeiouáâãàéêíóôõúü])';
/** An n or m that only makes the vowel before it nasal. */
const NASAL = '(?:n(?![h])|m)(?=[^aeiouáâãàéêíóôõúüˈ]|$)';
/** What s and z are heard before in the middle of a word: a voiced consonant. */
const VOICED = '(?=[bdgjlmnrvz])';

/** What differs between the two: final and unstressed vowels, t and d before i, and s and l at the end of a syllable. */
const rules = (brazil: boolean): ((form: string) => string | null) => reader([
  // Endings.
  [/am$/, 'ɐ̃w̃'], [/ens$/, brazil ? 'ẽj̃ s' : 'ɐ̃j̃ ʃ'], [/em$/, brazil ? 'ẽj̃' : 'ɐ̃j̃'], [/ém$/, brazil ? 'ẽj̃' : 'ɐ̃j̃'], [/éns$/, brazil ? 'ẽj̃ s' : 'ɐ̃j̃ ʃ'],
  ...(brazil ? [[/t(?=es?$|ˈ?[ií])/, 'tʃ'], [/d(?=es?$|ˈ?[ií])/, 'dʒ']] as const : []),
  [/(?<=ˈ)a(?=s?$)/, 'a'], [/a(?=s?$)/, 'ɐ'], [/ie$/, 'i'], [/e(?=s?$)/, brazil ? 'i' : 'ɨ'], [/o(?=s?$)/, 'u'],
  // Nasal vowels.
  [/ão/, 'ɐ̃w̃'], [/ãe/, 'ɐ̃j̃'], [/õe/, 'õj̃'], [/ã/, 'ɐ̃'], [/õ/, 'õ'],
  ...([['[aâá]', 'ɐ̃'], ['[eêé]', 'ẽ'], ['[ií]', 'ĩ'], ['[oôó]', 'õ'], ['[uú]', 'ũ']] as const).map(([letters, sound]) => [at(`${letters}${NASAL}`), sound] as const),
  // Vowels.
  // Not the u of "angustiante".
  [/(?<=[qg])u(?=ˈ?[eiéêí])/, ''], [/(?<=[qg])u(?=ˈ?[aoáâãàóôõ])|ü/, 'w'],
  // As in "famílias", like the "família" of Wiktionary.
  [/(?<=[bcdfglmnprstvzç])i(?=[ao]s?$)/, 'j'], [/^es(?=[^aeiouáâãàéêíóôõúüˈs])/, brazil ? 'i s' : 'i ʃ'],
  [/ei/, brazil ? 'e j' : 'ɐ j'], [/(?<=[aeoáéêóô]|(?<![qg])u)i(?!nh|[mnrlz](?:[^aeiou]|$))/, 'j'], [/(?<=[aeiáéêíó])u(?![mnrlz](?:[^aeiou]|$))/, 'w'], [/ou/, 'o w'],
  [/[áà]/, 'a'], [/é/, 'ɛ'], [/ê/, 'e'], [/í/, 'i'], [/ó/, 'ɔ'], [/ô/, 'o'], [/ú/, 'u'],
  ...(brazil ? [] : [[/(?<=ˈ)a(?=[mn])/, 'ɐ'], [/(?<=ˈ)e(?=nh|lh|ch|j|x)/, 'ɐ j'], [/a(?=l(?:[^aeiouáâãàéêíóôõúüˈh]|$))/, 'a'], [/o(?=l(?:[^aeiouáâãàéêíóôõúüˈh]|$))|^o(?=[bl])/, 'ɔ'], [/e(?=l$)/, 'ɛ']] as const),
  [/(?<=ˈ)e(?=[mn]|z[ao]|s[ao]|r(?:$|[ae]s?$|em$))/, 'e'], [/(?<=ˈ)e/, 'ɛ'], [/(?<=ˈ)o(?=[mnr](?:$|[aeo])|so$)/, 'o'], [/(?<=ˈ)o/, 'ɔ'], [/(?<=ˈ)a/, 'a'],
  [/a/, brazil ? 'a' : 'ɐ'], [/^e/, brazil ? 'e' : 'i'], [/e(?=[aou])/, brazil ? 'e' : 'j'], [/e/, brazil ? 'e' : 'ɨ'], [/i/, 'i'], [/o/, brazil ? 'o' : 'u'], [/u/, 'u'], [/y/, 'i'],
  // Consonants.
  [/ch/, 'ʃ'], [/lh/, 'ʎ'], [/nh/, 'ɲ'], [/^h|h/, ''], [/rr|^r|(?<=[nls])r/, 'ʁ'], [/r/, 'ɾ'], [/ss/, 's'], [at(`s?c${FRONT}|sç|ç`), 's'], [/qu?(?=ˈ?[eiéêí])|q|c|k/, 'k'],
  [at(`g${FRONT}|j`), 'ʒ'], [/g/, 'ɡ'], [at(`(?<=^ˈ?e)x${VOWEL}`), 'z'], [/x(?=[pt])/, brazil ? 's' : 'ʃ'], [/x/, 'ʃ'],
  [at(`(?<=[aeiouáâãàéêíóôõú])[sz]${VOWEL}`), 'z'], [at(`s${VOWEL}`), 's'], [at(`z${VOWEL}`), 'z'], [at(`[sz]${VOICED}`), brazil ? 'z' : 'ʒ'], [/(?<!^)[sz]/, brazil ? 's' : 'ʃ'], [/z/, 'z'], [/s/, 's'],
  [at(`l${VOWEL}|ll`), 'l'], [/l/, brazil ? 'w' : 'l'],
  ...['b', 'd', 'f', 'm', 'n', 'p', 't', 'v'].map((one) => [at(one), one] as const), [/w/, 'w'], [/ˈ/, 'ˈ'],
]);
const RULES = { brazil: rules(true), portugal: rules(false) };

/** The vowels of a syllable. Two next to each other are one if the second is an i or u that starts no other syllable. */
const SYLLABLE = /ão|ãe|õe|[aeo][iu](?!nh|[mnrlz](?:[^aeiou]|$))|iu$|ui$|[aeiouáâãàéêíóôõúü]/g;

/** The spelling always tells where the stress is: at the mark, or else by the last letters. */
function read(form: string, dialect: string): string | null {
  const letters = dialect === 'pt-br' ? RULES.brazil : RULES.portugal;
  // The mark of "à" and the wave of "irmã" are no accents, but the latter only ends words that are stressed there.
  const accent = form.search(/[áéíóúâêô]/);
  if (accent >= 0) return letters(`${form.slice(0, accent)}ˈ${form.slice(accent)}`);
  const vowels = [...form.replaceAll(/(?<=[qg])u(?=[eiao])/g, '-').matchAll(SYLLABLE)];
  const last = vowels.at(-1);
  if (!last) return null;
  const isWeak = /(?:^|[^aeo])[aeo]s?$|am$|ems?$|ens$|[aeiou][ao]s?$/.test(form) && !/[ãõ][oe]s?$/.test(form);
  const syllable = (isWeak && vowels.at(-2)) || last;
  return letters(`${form.slice(0, syllable.index)}ˈ${form.slice(syllable.index)}`);
}

/** Brazil has no single accent. The r before a consonant is the one of São Paulo, as in "porta", and all others are an h, as in most of the country. */
const BRAZIL: Readonly<Record<string, number>> = { 'São-Paulo': 0, Brazil: 1 };

/** Readings of common words that are hardly ever meant, such as "os" as the plural of the letter o and "para" for "stops". */
const NOT_MEANT: Readonly<Record<string, RegExp>> = {
  os: /[oɔ]/, pela: /ɛ/, pelas: /ɛ/, aqueles: /ɛ/, governo: /ˈɛ/, coração: /k ɔ/, corações: /k ɔ/, coragem: /k ɔ/, logo: /ɔ$/, moto: /ɔ$/, case: /ˈe/, tesouro: /tʃ/, date: /ˈe/, colher: /ˈe/, quanto: /^k ˈɐ/, uma: /ũ/, umas: /ũ/, numa: /ũ/, numas: /ũ/,
};

export const portuguese = (): Promise<Dictionaries> => fromWiktionary({
  language: 'Portuguese',
  code: 'pt_br',
  letters: /^[a-záâãàçéêíóôõúü]+$/,
  dialects: {
    // Both "vês" and "vêis" are heard; the former is closer to the spelling.
    'pt-br': (tags, ipa) => (tags.length === 0 ? 2 : tags.length === 1 && tags[0]! in BRAZIL ? BRAZIL[tags[0]!]! + (/js\W*$/.test(ipa) ? 0.05 : 0) : null),
    'pt-pt': (tags) => (tags.length === 0 ? 2 : tags.length === 1 && tags[0] === 'Portugal' ? 0 : null),
  },
  changes: [[/β/g, 'b'], [/ð/g, 'd'], [/ɣ/g, 'ɡ'], [/ɐ\u0303(?=\.?ˈ?[mnɲ])/g, 'a'], [/\u0303(?=\.?ˈ?[mnɲ])/g, '']],
  finish: (phonemes, word, dialect) => {
    if (NOT_MEANT[word]?.test(phonemes) || (dialect === 'pt-pt' && word === 'para' && phonemes.includes('ˈa'))) return null;
    // "Samba" and "tempo" have an m in every script, and "Lisboa" no u.
    const all = phonemes.replaceAll(/ɐ\u0303 (?=ˈ?[pb])/g, 'a m ').replaceAll(/[ẽĩõũ] (?=ˈ?[pb])/g, (nasal) => `${nasal.normalize('NFD')[0]!} m `).replaceAll(/(?<=o) w(?= ɐ)/g, '');
    return dialect === 'pt-br' ? all.replaceAll('ʁ', 'h') : all;
  },
  read,
  // Short for "senhora" and "senhorita".
  without: ['sra', 'sras', 'srta', 'srtas'],
});
