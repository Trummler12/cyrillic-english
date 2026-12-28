import { type Recipe, fromWiktionary } from './from-wiktionary.ts';
import { reader } from './spelling.ts';
import type { Dictionaries } from './sources.ts';

const FRONT = '(?=ˈ?[ieɛ])';
const VOWEL = '(?=ˈ?[aeɛioɔu])';
const AFTER_VOWEL = '(?<=[aeɛioɔu])';
const at = (pattern: string): RegExp => new RegExp(pattern);

/** The rules of spelling, for words with a mark that tells the stress and how open the vowel is. */
const letters = reader([
  [at(`cci${VOWEL}`), 'tʃː'], [at(`cc${FRONT}`), 'tʃː'], [/cch|cc/, 'kː'], [/cqu/, 'kː w'], [/qu/, 'k w'],
  [at(`sci${VOWEL}`), 'ʃ'], [at(`sc${FRONT}`), 'ʃ'],
  [/ch/, 'k'], [at(`ci${VOWEL}`), 'tʃ'], [at(`c${FRONT}`), 'tʃ'], [/c/, 'k'],
  [at(`ggi${VOWEL}`), 'dʒː'], [at(`gg${FRONT}`), 'dʒː'], [/ggh|gg/, 'ɡː'],
  [at(`gli${VOWEL}`), 'ʎ'], [/(?<!^)gl(?=ˈ?i)/, 'ʎ'], [/gn/, 'ɲ'],
  [/gh/, 'ɡ'], [at(`gi${VOWEL}`), 'dʒ'], [at(`g${FRONT}`), 'dʒ'], [/g/, 'ɡ'],
  // Between vowels as in the north and on television, where it is not doubled.
  [/ss/, 'sː'], [at(`${AFTER_VOWEL}s${VOWEL}`), 'z'], [/s(?=[bdgvlmnr])/, 'z'], [/s/, 's'],
  [/(?<=i)zz/, 'dzː'], [/zz/, 'tsː'], [/^z/, 'dz'], [/z/, 'ts'],
  ...['b', 'd', 'f', 'l', 'm', 'n', 'p', 'r', 't', 'v'].flatMap((one) => [[at(one + one), `${one}ː`], [at(one), one]] as const),
  [/h/, ''],
  [at(`(?<=[aeɛoɔ]|(?<![gq])u)i|(?<!ˈ)i${VOWEL}`), 'j'], [at(`(?<=[aeɛoɔ])u|(?<=g)u${VOWEL}|(?<!ˈ)u(?=ˈ?[ɔo])`), 'w'],
  ...['a', 'e', 'ɛ', 'i', 'o', 'ɔ', 'u'].map((one) => [at(one), one] as const), [/ˈ/, 'ˈ'],
]);

const MARKED: Readonly<Record<string, string>> = { à: 'ˈa', è: 'ˈɛ', é: 'ˈe', ì: 'ˈi', í: 'ˈi', ò: 'ˈɔ', ó: 'ˈo', ù: 'ˈu', ú: 'ˈu', á: 'ˈa' };

function read(form: string): string | null {
  const text = form.toLowerCase().replaceAll(/[àèéìíòóùúá]/g, (vowel) => MARKED[vowel]!);
  return text.includes('ˈ') || text.match(/[aeiou]/g)?.length === 1 ? letters(text) : null;
}

const CLITICS = /(?:me|te|se|ce|ve|glie)?(?:l[oaie]|ne)$|(?:mi|ti|si|ci|vi|gli)$/;

/** Pronouns that are written onto a verb and do not move its stress: "aiutarmi", "lasciami", "facendolo". */
function derive(word: string, formsOf: (word: string) => string[]): string[] {
  const base = word.replace(CLITICS, '');
  if (base === word) return [];
  const verbs = /[aei]r$/.test(base) ? formsOf(`${base}e`).map((form) => form.slice(0, -1)) : formsOf(base);
  return verbs.map((form) => form + word.slice(base.length));
}

/** A stressed vowel at the end of a syllable is long, unless the word ends there. It is not before gn, gl and sc, which count double, nor before the r of "parlo". */
const LONG = /(ˈ[aeɛioɔu])(?= [aeɛioɔu]| (?:[bdfɡkptv] [rl]|(?![ʎɲʃ] )[^ aeɛioɔujwː]+(?: [jw])?) [aeɛioɔu])/;

function finish(phonemes: string, word: string): string {
  // "Mai" and "voi" end like "sai" and "noi", which Wiktionary writes in either way.
  let result = phonemes.replace(/(ˈ[aeɛoɔu]) i$/, '$1 j').replace(LONG, '$1ː');
  // Always long between vowels, which the spelling does not show and nobody writes in another script.
  result = result.replaceAll(/(^| )([ʎɲʃ])ː/g, '$1$2');
  return word.includes('zz') ? result : result.replaceAll(/(ts|dz)ː/g, '$1');
}

/** What Wiktionary has no pronunciation of, and words of which another reading is rare. */
const USUAL: Readonly<Record<string, string>> = {
  crediamo: 'k r e d j ˈaː m o',
  della: 'd ˈe lː a', delle: 'd ˈe lː e', dello: 'd ˈe lː o', nella: 'n ˈe lː a', nelle: 'n ˈe lː e', nello: 'n ˈe lː o', negli: 'n ˈe ʎ i',
  dagli: 'd ˈa ʎ i', dalla: 'd ˈa lː a', dalle: 'd ˈa lː e', dallo: 'd ˈa lː o', sulla: 's ˈu lː a', sulle: 's ˈu lː e', sullo: 's ˈu lː o',
  sugli: 's ˈu ʎ i', alla: 'ˈa lː a', alle: 'ˈa lː e', allo: 'ˈa lː o', agli: 'ˈa ʎ i', col: 'k ˈo l', coi: 'k ˈo j', nei: 'n ˈe j', sui: 's ˈu j', bei: 'b ˈɛ j',
  dei: 'd ˈe j', può: 'p w ˈɔ', puo: 'p w ˈɔ', più: 'p j ˈu', piu: 'p j ˈu', già: 'dʒ ˈa', gia: 'dʒ ˈa', così: 'k o z ˈi', cosi: 'k o z ˈi',
  ciò: 'tʃ ˈɔ', cioè: 'tʃ o ˈɛ', perchè: 'p e r k ˈe', perche: 'p e r k ˈe', poiché: 'p o j k ˈe', dammi: 'd ˈa mː i', dimmi: 'd ˈi mː i',
  fammi: 'f ˈa mː i', dammelo: 'd ˈa mː e l o', dimmelo: 'd ˈi mː e l o', dottor: 'd o tː ˈo r', avermi: 'a v ˈeː r m i', capito: 'k a p ˈiː t o',
  subito: 's ˈuː b i t o', piano: 'p j ˈaː n o', piani: 'p j ˈaː n i', mezzo: 'm ˈɛ dzː o', mezza: 'm ˈɛ dzː a', mezzi: 'm ˈɛ dzː i',
  capitano: 'k a p i t ˈaː n o', pistola: 'p i s t ˈɔː l a', dieci: 'd j ˈɛː tʃ i', tenere: 't e n ˈeː r e', carino: 'k a r ˈiː n o',
  vestiti: 'v e s t ˈiː t i', esercito: 'e z ˈɛ r tʃ i t o', leggere: 'l ˈɛ dʒː e r e', leggera: 'l e dʒː ˈɛː r a', seguito: 's ˈeː ɡ w i t o',
  destino: 'd e s t ˈiː n o', razza: 'r ˈa tsː a', compito: 'k ˈo m p i t o', compiti: 'k ˈo m p i t i', bacio: 'b ˈaː tʃ o', baci: 'b ˈaː tʃ i',
  dettagli: 'd e tː ˈa ʎ i', bugia: 'b u dʒ ˈiː a', trovati: 't r o v ˈaː t i', tradito: 't r a d ˈiː t o', passati: 'p a sː ˈaː t i',
  sposati: 's p o z ˈaː t i', capita: 'k ˈaː p i t a', desideri: 'd e z i d ˈɛː r i', desidero: 'd e z ˈiː d e r o', panico: 'p ˈaː n i k o',
  auguri: 'a w ɡ ˈuː r i', incubo: 'ˈi n k u b o', incubi: 'ˈi n k u b i', panino: 'p a n ˈiː n o', panini: 'p a n ˈiː n i',
  ipotesi: 'i p ˈɔː t e z i', fatica: 'f a t ˈiː k a', pagano: 'p ˈaː ɡ a n o', demoni: 'd ˈɛː m o n i', armati: 'a r m ˈaː t i',
  preoccupati: 'p r e o kː u p ˈaː t i', occupati: 'o kː u p ˈaː t i', stivali: 's t i v ˈaː l i', mobili: 'm ˈɔː b i l i', marine: 'm a r ˈiː n e',
  indica: 'ˈi n d i k a', antico: 'a n t ˈiː k o', antichi: 'a n t ˈiː k i', antica: 'a n t ˈiː k a', innamorati: 'i nː a m o r ˈaː t i',
  bloccati: 'b l o kː ˈaː t i', aprile: 'a p r ˈiː l e', viola: 'v i ˈɔː l a', tacchino: 't a kː ˈiː n o', impiegati: 'i m p j e ɡ ˈaː t i',
  isolati: 'i z o l ˈaː t i', vomito: 'v ˈɔː m i t o', legami: 'l e ɡ ˈaː m i', portale: 'p o r t ˈaː l e', chiamati: 'k j a m ˈaː t i',
  potevamo: 'p o t e v ˈaː m o', facevamo: 'f a tʃ e v ˈaː m o', invitati: 'i n v i t ˈaː t i', mio: 'm ˈiː o', ok: 'o k ˈɛ j', okay: 'o k ˈɛ j',
  non: 'n ˈo n', film: 'f ˈi l m',
};

const RECIPE: Recipe = {
  language: 'Italian',
  code: 'it',
  // Marks inside a word are only for dictionaries.
  letters: /^[a-z]*[a-zàèéìíòóùú]$/,
  // The standard and the north come first. Any other note is about a region or a style that few speakers share. "Traditional"
  // is how the older dictionaries have it. Between vowels the north says every s as in "rose", so that "casa" and "case" are alike.
  dialects: {
    'it-it': (tags, ipa) => {
      if (tags.some((tag) => /syntactic|dialect|Tuscany|Switzerland/i.test(tag))) return null;
      const voiceless = /[aeɛioɔu]\.?ˈ?s\.?[aeɛioɔu]/.test(ipa) ? 0.05 : 0;
      return voiceless + (tags.length === 0 ? 0.5 : tags.some((tag) => /standard|northern/i.test(tag)) ? 0.4 : 1);
    },
  },
  changes: [[/[*°]/g, '']],
  finish,
  read,
  derive,
  marks: /[aeiou]/,
  usual: USUAL,
};

export const italian = (): Promise<Dictionaries> => fromWiktionary(RECIPE);
