import { fromWiktionary } from './from-wiktionary.ts';
import { reader, stressedAt } from './spelling.ts';
import type { Dictionaries } from './sources.ts';

const letters = reader([
  // Two letters for one sound, except where "nad" and "in" meet another word.
  [/(?<=^i)nj(?=ek)/, 'n j'], [/(?<=^na)dž(?=[iu])/, 'd ʒ'],
  [/lj/, 'ʎ'], [/nj/, 'ɲ'], [/dž/, 'dʒ'], [/đ/, 'dʑ'], [/ć/, 'tɕ'], [/č/, 'tʃ'], [/š/, 'ʃ'], [/ž/, 'ʒ'], [/c/, 'ts'], [/h/, 'x'], [/n(?=[kg])/, 'ŋ'], [/g/, 'ɡ'],
  ...['a', 'b', 'd', 'e', 'f', 'i', 'j', 'k', 'l', 'm', 'n', 'o', 'p', 'r', 's', 't', 'u', 'v', 'z'].map((one) => [new RegExp(one), one] as const),
]);

/** Every letter has one sound. The spelling does not show the stress, but it is never on the last syllable. */
function read(form: string): string | null {
  const phonemes = letters(form);
  return phonemes && ((form.match(/[aeiou]/g) ?? []).length < 3 ? stressedAt(phonemes, 0) : phonemes);
}

/** Endings and pairs of letters that names and words from English do not have. */
const CROATIAN = /(?:[bcdfghjklmnprstvz](?:ova|ovi|ovima|ima|ama|om|og|oga|omu|oj|ih|im|ti|la|li|lo|mo|te|ju|ši|ući)|ija|ije|iju|iji|ijom|sko|ska|ski|ske|sku|cija|nje|nja|nju|ujete|[aiu]jem[o]?|irati|irao|irala|iran[aieo]?|jeti|kao|gao|dao|sao|tao|zao|lao|vao|nao|čki|evi|osti)$|^(?:ne|po|pre|pri|pro|iz|za|na|ob|od|raz|do|u|naj)[bcdfghjklmnprstvz]+[aeiou]|ije|lj|nj[aeiou]|cij|sk[aeou]/;

/** Words that Wiktionary lacks, which could be of another language by their letters, and names in the forms of their cases. */
const LISTED = `tome htio sletio stanite djeteta drveta isuse isusa amerika amerike ameriku americi afrika afrike afriku africi london londona londonu berlin berlina berlinu moskva moskve moskvi japan japana japanu meksiko meksika meksiku
krk brač tuđman tuđmana slavonija slavonije dubrovački dubrovačka dubrovačke prijedor dalmacija dalmacije dalmaciji dalmaciju jadran jadrana jadranu tragove znakove poanta poantu koordinate svjedoci zvuci zvukove isprva vjetra satove kabina kabini kabinu klinika klinici kliniku sestara
osmjeh pravedno blesavo tvrdoglav tvrdoglava instrument generator kompliment laptop mentor subjekt parking pajdo mrtvozornik`;

export const croatian = (): Promise<Dictionaries> => fromWiktionary({
  language: 'Serbo-Croatian', code: 'hr', letters: /^[abcčćdđefghijklmnoprsštuvzž]+$/,
  dialects: { 'hr-hr': (tags) => (tags.length === 0 || tags.join() === 'Croatia' ? 0.5 : null) },
  // The marks of the tones are where the stress is.
  changes: [[/ʋ/g, 'v']],
  read,
  derive: (word, formsOf) => {
    if (word.length < 3 || !/[aeiour]/.test(word)) return [];
    if (/[čćđšž]/.test(word) || CROATIAN.test(word)) return [word];
    const base = word.replace(/^(?:ne|naj)/, '');
    return [base, ...['', 'a', 'o', 'e', 'i', 'ti'].flatMap((ending) => [1, 2].map((cut) => base.slice(0, -cut) + ending))].some((one) => one.length > 2 && one !== word && formsOf(one).length > 0) ? [word] : [];
  },
  rulesFirst: true,
  readsNames: true,
  usual: Object.fromEntries('ja ti mi vi on i a u o s k je su da ne se za na od do iz po bi što kad ako ali kao hrvatska hrvatske hrvatskoj zagreb zagreba zagrebu split splita rijeka rijeke osijek dubrovnik dubrovnika zadar zadra hvar tesla tesle'.split(' ').concat(LISTED.split(/\s+/)).map((word) => [word, read(word)!])),
});
