import { fromWiktionary } from './from-wiktionary.ts';
import { reader } from './spelling.ts';
import type { Dictionaries } from './sources.ts';

const at = (pattern: string): RegExp => new RegExp(pattern);
/** In front of these, k, g, ch and gh are said further ahead. */
const FRONT = '(?=ˈ?[εηιυϊϋ]|[αο]ˈ?ι)';
/** An i between a consonant and the vowel with the stress is no syllable of its own. */
const GLIDE = '(?:ε?ι(?=ˈ[αεοω]|οˈυ)|οι(?=ˈ[αοω]))';
const VOICED = '(?=[βγδζμρ]|ντ|μπ)';
const VOICELESS = '(?=[θκξπσςτφχψ]|$)';

const letters = reader([
  // With the stress on the first letter they are two vowels: "τσάι".
  [/(?<=ˈ)αι/, 'a i'], [/(?<=ˈ)οι/, 'o i'], [/(?<=ˈ)ει/, 'e i'], [/αˈυ(?=[θκξπσςτφχψ]|$)/, 'ˈ a f'], [/αˈυ/, 'ˈ a v'], [/εˈυ(?=[θκξπσςτφχψ]|$)/, 'ˈ e f'], [/εˈυ/, 'ˈ e v'],
  [at(`αυ${VOICELESS}`), 'a f'], [/αυ/, 'a v'], [at(`ευ${VOICELESS}`), 'e f'], [/ευ/, 'e v'], [at(`ηυ${VOICELESS}`), 'i f'], [/ηυ/, 'i v'],
  [/αˈι/, 'ˈ e'], [/[εου]ˈι/, 'ˈ i'], [/οˈυ/, 'ˈ u'], [/αι/, 'e'], [/ου/, 'u'],
  // After a consonant.
  [/γ(?:ε?ι(?=ˈ?[αεοω])|υ(?=ˈ?α))/, 'j'], [/ποι(?=ˈ?[οα])/, 'p ç'], [at(`(?:γκ|γγ)${GLIDE}`), 'ɟ'], [at(`κ${GLIDE}`), 'c'], [at(`χ${GLIDE}`), 'ç'],
  // Nor is one in the plurals of nouns such as "σπίτι", which are far more common than adjectives such as "κύρια".
  [/(?<=τ)ι(?=α$)/, 'ç'], [/(?<=[αεηιουˈ][δρ])ι(?=α$)/, 'j'], [/νι(?=α$)/, 'ɲ'], [/λλ?ι(?=α$)/, 'ʎ'],
  [at(`νν?${GLIDE}`), 'ɲ'], [at(`λλ?${GLIDE}`), 'ʎ'], [at(`(?<=μ)${GLIDE}`), 'ɲ'], [at(`(?<=[πτφθσξψ])${GLIDE}`), 'ç'], [at(`(?<=[βγδζρ])${GLIDE}`), 'j'],
  [/[εου]ι/, 'i'],
  [/γ(?=γν)/, 'ŋ'], [at(`γγ${FRONT}|(?<=[α-ωϊϋˈ])γκ${FRONT}`), 'ŋ ɟ'], [/γγ|(?<=[α-ω])γκ/, 'ŋ ɡ'], [at(`γκ${FRONT}`), 'ɟ'], [/γκ/, 'ɡ'], [at(`γχ${FRONT}`), 'ŋ ç'], [/γχ/, 'ŋ x'], [/γξ/, 'ŋ k s'],
  [/μ(?=πτ)/, 'm'], [/(?<=[α-ω])μπ/, 'm b'], [/μπ/, 'b'], [/(?<=[α-ω])ντ/, 'n d'], [/ντ/, 'd'], [/τσ/, 'ts'], [/τζ/, 'dz'],
  [at(`γ${FRONT}`), 'j'], [/γ/, 'ɣ'], [at(`κκ${FRONT}|κ${FRONT}`), 'c'], [at(`χ${FRONT}`), 'ç'], [/χ/, 'x'], [at(`σ${VOICED}`), 'z'],
  ...([['β', 'v'], ['δ', 'ð'], ['ζ', 'z'], ['θ', 'θ'], ['κ', 'k'], ['λ', 'l'], ['μ', 'm'], ['ν', 'n'], ['π', 'p'], ['ρ', 'ɾ'], ['σ', 's'], ['τ', 't'], ['φ', 'f']] as const)
    // Doubled letters are said once.
    .map(([letter, sound]) => [at(`${letter}${letter}?`), sound] as const),
  [/ξ/, 'k s'], [/ψ/, 'p s'], [/ς/, 's'],
  [/α/, 'a'], [/ε/, 'e'], [/[ηιυϊϋ]/, 'i'], [/[οω]/, 'o'], [/ˈ/, 'ˈ'],
]);

const MARKED: Readonly<Record<string, string>> = { ά: 'α', έ: 'ε', ή: 'η', ί: 'ι', ό: 'ο', ύ: 'υ', ώ: 'ω', ΐ: 'ϊ', ΰ: 'ϋ' };

/** The spelling shows the stress. Words without a mark have a single syllable, so that an i in "για" is none. */
function read(form: string): string | null {
  const text = form.normalize('NFC').toLowerCase().replaceAll(/[άέήίόύώΐΰ]/g, (one) => `ˈ${MARKED[one]}`);
  return letters(text.includes('ˈ') ? text : text.replace(/([ιυ])([αεοω])(?=[ςν]?$)/, '$1ˈ$2'));
}

/** A second stress that only comes from the next word: "η οικογένειά μου". */
const single = (word: string): string => word.replace(/^(.*[άέήίόύώ].*)([άέήίόύώ])(?=[^άέήίόύώ]*$)/, (_, start: string, last: string) => start + MARKED[last]!);

export const greek = (): Promise<Dictionaries> => fromWiktionary({
  language: 'Greek', code: 'el', letters: /^[α-ωάέήίόύώϊϋΐΰ]+$/,
  dialects: { 'el-gr': (tags) => (tags.length === 0 ? 0.5 : null) },
  // The two are always said as one, which not every entry shows.
  changes: [[/r/g, 'ɾ'], [/t\.?s/g, 't\u2060s'], [/d\.?z/g, 'd\u2060z']],
  read,
  // The glide is the same sound after voiceless consonants, where only the closest ear tells it apart.
  // K and g stay what they are before e and i. Going by their narrower sound, scripts write a t and a d: "ティエ" for "και".
  finish: (phonemes) => phonemes.replaceAll(/(?<=[ptθfs] )ç(?= ˈ?[aou])/g, 'j')
    .replaceAll(/[cɟ](?= ˈ?[ei])/g, (one) => (one === 'c' ? 'k' : 'ɡ')).replaceAll(/[cɟ](?= |$)/g, (one) => (one === 'c' ? 'k j' : 'ɡ j')),
  // Children, not a game; these are not said like the plurals of nouns.
  usual: { παιδιά: 'p e ð j ˈa', κύρια: 'k ˈi ɾ i a', κι: 'k i', ίδια: 'ˈi ð i a', αιώνια: 'e ˈo n i a' },
  // The spelling also tells how the forms of names are said, such as "Αθήνας", which are not taken from Wiktionary.
  derive: (word, formsOf) => (single(word) !== word ? formsOf(single(word)) : /[άέήίόύώΐΰ]/.test(word) ? [word] : []),
});
