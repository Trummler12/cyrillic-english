import { fromWiktionary } from './from-wiktionary.ts';
import { assimilated, reader, stressedAt } from './spelling.ts';
import type { Dictionaries } from './sources.ts';

const at = (pattern: string): RegExp => new RegExp(pattern);
const letters = reader([
  // Not in "ten", "teraz" and "jeden", nor in endings of adjectives.
  [/t(?=e(?:n|nt.*|j|jto|da|raz|ho|xt.*|lef.*|le.*|ch.*|or.*|st.*|rm.*|m.*|dy)$)/, 't'], [/(?<=^j?e)d(?=en)/, 'd'], [/t(?=ej$)/, 't'], [/d(?=ej$)/, 'd'], [/n(?=ej$)/, 'n'],
  [/(?<=ho)t(?=el)/, 't'], [/ď|d(?=i|í|e)/, 'ɟ'], [/ť|t(?=i|í|e)/, 'c'], [/ň|n(?=i|í|e)/, 'ɲ'], [/ľ/, 'ʎ'], [/ĺ/, 'l'], [/ŕ/, 'r'],
  [/ch/, 'x'], [/dž/, 'dʒ'], [/dz/, 'dz'], [/č/, 'tʃ'], [/c/, 'ts'], [/š/, 'ʃ'], [/ž/, 'ʒ'], [/x/, 'k s'], [/qu/, 'k v'], [/w/, 'v'], [/n(?=[kg])/, 'ŋ'], [/g/, 'ɡ'],
  [/ô/, 'w o'], [/i(?=[aeu])/, 'j'], [/(?<=[aeo])u/, 'w'], [/ä/, 'e'],
  [/á/, 'aː'], [/é/, 'eː'], [/[íý]/, 'iː'], [/ó/, 'oː'], [/ú/, 'uː'], [/a/, 'a'], [/e/, 'e'], [/[iy]/, 'i'], [/o/, 'o'], [/u/, 'u'],
  ...['b', 'd', 'f', 'h', 'j', 'k', 'l', 'm', 'n', 'p', 'r', 's', 't', 'v', 'z'].map((one) => [at(one), one] as const),
]);

/** The stress is always on the first syllable. */
function read(form: string): string | null {
  const phonemes = letters(form);
  // A v at the end is nearly a vowel, and so never becomes an f.
  return phonemes && stressedAt(assimilated(phonemes, { weak: 'v', h: 'x' }).replace(/f$/, form.endsWith('v') ? 'v' : 'f'), 0);
}

/** Endings and pairs of letters that names and words from English do not have. */
const SLOVAK = /(?:[bcdfghjklmnprstvz](?:ova|ovi|ho|mu|ej|ovať|uje|ujem|ujú|li|la|lo|me|te|ia|iu|ou|ov|ami|och|om|ach|k[aeou]|sl[ae]|tn[aeo]|ck[ay])|cia|cie|cii|sa|ť|[^aeiou][aiu]l[aio]|oval|nul|nosti)$|^(?:ne|po|pre|pri|vy|za|na|ob|od|roz|do|u)[bcdfghjklmnprstvz]+[aeiou]|ij|je|sk[aeou]|ck[aeou]/;

/** Words that Wiktionary lacks, which could be of another language by their letters, and names. */
const SHORT = `tak ale tu nikdy sem keby nech takto spolu vlastne kam niekedy fajn sama niekde znie priamo pravdepodobne zmysel rovnako nikoho jasne stratil nikomu ta pohyb zrazu
osobne zistil niekam vina mobil opatrne silu ako ani aby ak bol bola boli bolo bude budem by dnes ich iba jeho jej kde kedy kto len lebo medzi moja moje na nad nie od on ona oni ono po pod podľa pre pri proti sa so toto tohto toho tom tomu tieto vo za zo
druh druhu druhov druhy rod rodu rodov druhej rozvoj rozvojom typ typu však prostredie prostredia postavenie svoje svojich svojej
tatry tatier tatrách štúr štúra bryndza bratislavský bratislavská bratislavské petržalka petržalky devín
rovno hlavne moment sranda sily kontakt klub park sotva isto tvrdo doby zas hotovo sakra zbrane rande región stanica stanici vznikol tvar okolie
dunaja dunaji prešov nitra poprad martin trenčín žilina košice bratislave bratislavy slovensku slovenska košiciach dunaj`;

/** Only the one with a mark, "ľ", is soft for most speakers. After a soft consonant, the j of "ie" and "ia" is not heard on its own. A long r or l is written once. */
const finish = (phonemes: string, word: string): string => stressedAt(phonemes
  .replaceAll(/(?<=[ɲcɟʎ]) j(?= ˈ?[aeiou])/g, '').replaceAll(/([rl])ː/g, '$1')
  .replaceAll(/ʎ(?= ˈ?[eij])/g, 'l').replace(/v$/, word.endsWith('ou') ? 'w' : 'v'), 0);

export const slovak = (): Promise<Dictionaries> => fromWiktionary({
  language: 'Slovak', code: 'sk', letters: /^[a-záäčďéíĺľňóôŕšťúýž]+$/,
  dialects: { 'sk-sk': (tags) => (tags.length === 0 ? 0.5 : null) },
  changes: [[/ɦ/g, 'h'], [/ʋ/g, 'v'], [/ɔ/g, 'o'], [/ɪ\u032f/g, 'j'], [/i\u032f/g, 'j'], [/u\u032f/g, 'w'], [/[æɛ]/g, 'e'], [/ɪ/g, 'i'], [/ɐ\u032f/g, ''], [/vw/g, 'v'], [/ou̯/g, 'ow']],
  finish,
  read,
  // Wiktionary has few Slovak words. One with a letter or an ending that hardly any other language has is Slovak, and so follows the rules.
  derive: (word, formsOf) => {
    if (!/[aeiouyáéíóúýäôlrŕĺ]/.test(word)) return [];
    if (/[áäčďéíĺľňôŕšťúýž]/.test(word) || (word.length > 2 && SLOVAK.test(word))) return [word];
    const base = word.replace(/^(?:ne|naj)/, '');
    return [base, base.slice(0, -1), base.slice(0, -2), `${base.slice(0, -1)}a`, `${base.slice(0, -1)}o`].some((one) => one.length > 2 && one !== word && formsOf(one).length > 0) ? [word] : [];
  },
  usual: {
    ...Object.fromEntries(SHORT.split(/\s+/).map((word) => [word, finish(read(word)!, word)])),
    i: 'i', v: 'v', z: 'z', s: 's', k: 'k', som: 's o m', si: 's i', sme: 's m e', ste: 's t e', sú: 's uː', nej: 'ɲ e j', ten: 't e n', tento: 't ˈe n t o', no: 'n o',
  },
});
