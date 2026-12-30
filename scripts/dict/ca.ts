import { isVowel } from '../../src/engine/phonemes.ts';
import { fromWiktionary } from './from-wiktionary.ts';
import { reader } from './spelling.ts';
import type { Dictionaries } from './sources.ts';

const at = (pattern: string): RegExp => new RegExp(pattern);
const VOWELS = 'aàeèéiíïoòóuúü';
const VOWEL = `(?=ˈ?[${VOWELS}])`;
const FRONT = '(?=ˈ?[eèéiíï])';
/** What an s is voiced in front of. */
const VOICED = '(?=[bdgjlmnrvz])';

/** In the centre, vowels without the stress are weak, and some consonants at the end are silent. Valencia says what is written. */
const rules = (central: boolean): ((form: string) => string | null) => reader([
  // The ends of words.
  ...(central ? [[/(?<=ˈ[aeèéiíoòóuú])r(?=s?$)/, ''], [/(?<=[nl])t(?=s?$)/, ''], [/(?<=m)p(?=s?$)/, ''], [/(?<=n)[cg](?=s?$)/, ''], [/(?<=[^aàeèéiíoòóuú]s)t(?=s$)/, '']] as const : []),
  [/(?<=[aàeèéoòóuú])ig$/, 'tʃ'], [/(?<=i)g$/, 'tʃ'], [/b(?=s?$)/, 'p'], [/d(?=s?$)/, 't'], [/g(?=s?$)/, 'k'],
  // Groups of consonants.
  [/tx/, 'tʃ'], [at(`t[jg]${VOWEL}`), 'dʒ'], [/tz/, central ? 'dz' : 'z'], [/ny/, 'ɲ'], [/l·l/, 'lː'], [/ll/, 'ʎ'], [/rr|^r|(?<=[nls])r/, 'r'], [at(`r(?=[^${VOWELS}ˈs]|s?$)`), central ? 'r' : 'ɾ'], [/r/, 'ɾ'],
  [at(`(?<=[aàeèéoòóuú])ix`), central ? 'ʃ' : 'j ʃ'], [at(`(?<=^ˈ?e)x${VOWEL}`), 'ɡ z'], [/^x|(?<=[nr])x/, central ? 'ʃ' : 'tʃ'], [/xc(?=ˈ?[eèéií])|x/, 'k s'],
  [/ss|ç/, 's'], [at(`sc${FRONT}`), 's'], [at(`c${FRONT}`), 's'], [/q[uü](?=ˈ?[aàoòó])|qü|cü/, 'k w'], [/qu|q|c|k/, 'k'],
  [at(`(?<=[${VOWELS}])s${VOWEL}`), 'z'], [at(`s${VOICED}`), 'z'], [/s/, 's'], [/z/, 'z'],
  [/gü|gu(?=ˈ?[aàoòó])/, 'ɡ w'], [at(`gu${FRONT}`), 'ɡ'], [at(`g${FRONT}|j`), central ? 'ʒ' : 'dʒ'], [/g(?=n)/, 'ŋ'], [/g/, 'ɡ'],
  [/n(?=ll|j)|n(?=gˈ?[eèéií])/, 'ɲ'], [at(`n(?=[kgq]|c(?!ˈ?[eèéií]))`), 'ŋ'], [central ? /n(?=[bpmv])/ : /n(?=[bpm])/, 'm'], [/h/, ''], [/v/, central ? 'b' : 'v'], [/(?<=m)p(?=t)/, ''], [/w/, 'w'], [/y/, 'j'],
  ...['b', 'd', 'f', 'l', 'm', 'n', 'p', 't'].map((one) => [at(one), one] as const),
  // Vowels. Only the one after another is the weaker half of a diphthong.
  [/(?<=[aàeèéoòóú]|(?<![qg])u)i(?!ˈ)/, 'j'], [/(?<=[aàeèéiíoòó])u(?!ˈ)/, 'w'], [/^i(?=ˈ?[aeo])/, 'j'],
  [/[àá]/, 'a'], [/è/, 'ɛ'], [/é/, 'e'], [/ò/, 'ɔ'], [/ó/, 'o'], [/[íï]/, 'i'], [/[úü]/, 'u'],
  [/(?<=ˈ)a/, 'a'], [/(?<=ˈ)e(?=n|m|r$|s$)/, 'e'], [/(?<=ˈ)e/, central ? 'ɛ' : 'e'], [/(?<=ˈ)o(?=[nms]|rs?$)/, 'o'], [/(?<=ˈ)o/, 'ɔ'],
  [/a/, central ? 'ə' : 'a'], [/e/, central ? 'ə' : 'e'], [/i/, 'i'], [/o/, central ? 'u' : 'o'], [/u/, 'u'], [/ˈ/, 'ˈ'],
]);
const CENTRAL = rules(true);
const VALENCIAN = rules(false);

/** The vowels of a syllable. The u of "que" is not heard, and the one of "aigua" is no syllable. */
const SYLLABLE = /[aeo][iu](?![aeo])|[iu]u|ui|[aeiouïü]/g;

/** The spelling always tells where the stress is: at the mark, or else by the last letters. */
function read(form: string, dialect: string): string | null {
  const letters = dialect === 'ca-es' ? CENTRAL : VALENCIAN;
  // An adverb keeps the mark of its adjective, but is stressed at the end: "públicament".
  if (/[àáèéíòóú].*ment$/.test(form)) return letters(form.replace(/ent$/, 'ˈent'));
  const accent = form.search(/[àáèéíòóú]/);
  if (accent >= 0) return letters(`${form.slice(0, accent)}ˈ${form.slice(accent)}`);
  const heard = form.replaceAll(/(?<=[qg])[uü](?=[aeio])/g, '-').replace(/(?<=[aeou])i(?=x|g$)/g, '-');
  const vowels = [...heard.matchAll(SYLLABLE)];
  const last = vowels.at(-1);
  if (!last) return null;
  const syllable = (/[aeo]s?$|(?:^|[^aeiou])[iuïü]s?$|[ei]n$/.test(heard) && vowels.at(-2)) || last;
  return letters(`${form.slice(0, syllable.index)}ˈ${form.slice(syllable.index)}`);
}

/** An m in front of an f and an s at the end of "les" are heard by what follows. The spelling tells which sound is meant. */
const finish = (phonemes: string, word: string): string => (/m[fv]/.test(word) ? phonemes.replace(/n(?= [fv])/, 'm') : phonemes).replace(/z$/, 's');

/** Function words, of which Wiktionary also has the names of letters or rare words that are spelled the same. */
const FUNCTION_WORDS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  'ca-es': {
    a: 'ə', i: 'i', de: 'd ə', la: 'l ə', en: 'ə n', les: 'l ə s', es: 'ə s', ens: 'ə n s', me: 'm ə', te: 't ə', se: 's ə', des: 'd ˈe s', que: 'k ə', per: 'p ə r', ser: 's ˈe', fer: 'f ˈe', poder: 'p u d ˈe',
    por: 'p ˈo', mes: 'm ˈe s', son: 's ˈɔ n', ton: 't u n', mel: 'm ˈɛ l', ses: 's ə s', nos: 'n u s', ho: 'u', mons: 'm ˈo n s',
  },
  'ca-valencia': { i: 'i', ho: 'o', per: 'p e ɾ', jo: 'dʒ ˈɔ', llavors: 'ʎ a v ˈɔ ɾ s' },
};

/** Two entries of one word often differ in whether a last r is heard, which speakers do not agree about. */
const withoutR = (ipa: string): string => ipa.replace(/ [rɾ]$/, '');

/** How many vowels come after the stress. */
const afterStress = (ipa: string): number => ipa.slice(ipa.indexOf('ˈ')).split(' ').filter(isVowel).length;

export async function catalan(): Promise<Dictionaries> {
  const all = await fromWiktionary({
    language: 'Catalan',
    code: 'ca',
    letters: /^[a-zàçèéíïòóúü·]+$/,
    dialects: {
      'ca-es': (tags) => (tags.includes('Central') && !tags.includes('colloquial') ? 0 : tags.length === 0 ? 0.5 : null),
      'ca-valencia': (tags) => (tags.includes('Valencia') ? 0 : tags.length === 0 ? 0.5 : null),
    },
    // Stops that are weaker between vowels are the same sounds to speakers, as in Spanish.
    changes: [[/ɱ/g, 'n'], [/β/g, 'b'], [/ð/g, 'd'], [/ɣ/g, 'ɡ'], [/\u0361/g, '\u2060'], [/(?<=[aeouɛɔə][\u031e]?)i\u032f/g, 'j']],
    finish,
    read,
    marks: /[aeiou]/,
  });
  for (const [dialect, dict] of Object.entries(all)) {
    for (const [word, list] of dict) {
      // A form takes the kind of its e or o from its word, but not where the stress is: "perdre", "perduda".
      const regular = read(word, dialect);
      const fitting = regular ? list.filter((ipa) => !ipa.includes('ˈ') || afterStress(ipa) === afterStress(regular)) : list;
      const known = fitting.length > 0 ? fitting : [finish(regular!, word)];
      const readings = FUNCTION_WORDS[dialect]![word]?.split('|') ?? known.filter((one, i) => known.findIndex((other) => withoutR(other) === withoutR(one)) === i);
      // Only words without a stress of their own have such a vowel alone: "que", "el".
      dict.set(word, readings.map((ipa) => ipa.replace('ˈə', 'ə')));
    }
    for (const [word, ipa] of Object.entries(FUNCTION_WORDS[dialect]!)) dict.set(word, [ipa]);
  }
  return all;
}
