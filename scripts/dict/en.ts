import { arpabetToIpa, americanToBritish, britfoneToIpa, isSpelledOut, withBothReadings, withEvenEnding } from './en-convert.ts';
import { correct } from './corrections.ts';
import { amended, correctForms } from './en-american.ts';
import { australian, inAccent, newZealand, scottish } from './en-accents.ts';
import { accentWiktionary, type ACCENTS, britishWiktionary, likeItsBase } from './en-wiktionary.ts';
import { type Dict, type Dictionaries, download } from './sources.ts';
import { WEAK, withWritten } from './written.ts';
import { withoutWritten } from '../../src/engine/phonemes.ts';

const CMUDICT = 'https://raw.githubusercontent.com/cmusphinx/cmudict/74790861f652b15e4ac49015a90074ad62a27690/cmudict.dict';
const BRITFONE = 'https://raw.githubusercontent.com/JoseLlarena/Britfone/1062be14adc96c358f2087ac5449d72130c7a6f4/britfone.main.3.0.1.csv';

function add(dict: Dict, key: string, ipa: string): void {
  const word = key.replace(/\(\d+\)$/, '').toLowerCase();
  if (!/^[a-z]+(?:'[a-z]+)*$/.test(word)) return;
  const list = dict.get(word) ?? [];
  if (!list.includes(ipa)) list.push(ipa);
  dict.set(word, list);
}

/**
 * British keeps the sound of a weak i, where Americans have a schwa: "cyrillic", "university". Britfone does so in 95 % of all
 * words. An l or r that ends the syllable takes it away, as in "pencil".
 */
const withBritishI = (ipa: string): string => withoutWritten(ipa.replaceAll(/ə\/i(?! [lɹ](?: [^ˈˌaeiouæɑɒɔəɛɜɪʊʌ]|$))/g, 'ɪ'));

const unstressed = (ipa: string): string => ipa.replace(/[ˈˌ]/g, '');

/** Accents differ in their vowels, so other consonants are a slip of an author, as in "ankle" with a b. Only the "ch" of "loch" is a sound of its own. */
const consonants = (ipa: string): string => ipa.split(' ').filter((one) => !/^[ˈˌ]?[aeiouæɑɒɔəɛɜɪʊʌɐʉøœɵɘɯ]|^[jwɹ]$/.test(one)).join(' ').replaceAll('x', 'k');

/** The words of an accent by its rules, but as Wiktionary has them where it does, as well as their forms. */
async function corrected(rules: Dict, accent: keyof typeof ACCENTS): Promise<Dict> {
  const known = await accentWiktionary(new Set(rules.keys()), accent);
  return new Map([...rules].map(([word, list]) => {
    if (list.length > 1) return [word, list];
    const own = known.get(word)?.[0] ?? likeItsBase(word, list[0]!, rules, (base) => known.get(base), (ending) => ending);
    return [word, own && consonants(own) === consonants(list[0]!) && !/ə ə/.test(own) ? [own] : list];
  }));
}

export async function english(): Promise<Dictionaries> {
  const us: Dict = new Map();
  for (const line of await download(CMUDICT)) {
    const [key, ...phones] = line.split('#')[0]!.trim().split(/\s+/);
    add(us, key!, arpabetToIpa(phones));
  }

  // Abbreviations that are read in full, but have the sound of the short form or of another word here.
  // "Id" is one of Freud's terms in the source, and nearly always a user's on the web.
  // Those that are words themselves, such as "sat" and "no", are told by the period in the text.
  const dropped = new Set(['st', 'gen', 'sen', 'maj', 'jun', 'sep', 'sept', 'oct', 'nov', 'dec', 'mon', 'tue', 'thur', 'rev', 'gov', 'ave', 'id']);
  // "Drive" comes first in the source.
  us.get('dr')!.reverse();

  // A word in capitals is left alone, as it may be spelled out ("PM"), so "pm" should be too. If a
  // word sounds the same that is not spelled out, it has become a word of its own: "ok" and "okay".
  const ownSounds = new Set([...us].flatMap(([word, list]) => list.filter((ipa) => !isSpelledOut(word, ipa)).map(unstressed)));
  for (const [word, list] of us) {
    const spelled = list.filter((ipa) => isSpelledOut(word, ipa) && !ownSounds.has(unstressed(ipa)));
    if (spelled.length === 0) continue;
    // What is left can be the long form of the abbreviation, such as "television".
    const words = list.filter((ipa) => !spelled.includes(ipa) && (spelled[0] !== list[0] || ipa.split(' ').length <= word.length + 1));
    if (words.length > 0) us.set(word, words);
    else dropped.add(word);
  }

  const native: Dict = new Map();
  for (const line of await download(BRITFONE)) {
    const cut = line.indexOf(', ');
    add(native, line.slice(0, cut), britfoneToIpa(line.slice(cut + 2).trim().split(/\s+/)));
  }

  for (const dict of [us, native]) for (const word of dropped) dict.delete(word);

  // Before the other accents are derived, so that they get it right as well.
  const source = new Map(us);
  const { slips, names } = await amended(us, native);
  for (const [word, list] of [...slips, ...names]) if (!dropped.has(word)) us.set(word, list);
  correctForms(us, source);
  const amendedUs = new Map(us);
  correct('en-us', us);
  correctForms(us, amendedUs);

  const written = withWritten(us, WEAK.en!);
  const wiktionary = await britishWiktionary(new Set(us.keys()));
  const gb: Dict = new Map(native);
  let read = 0;
  for (const [word, list] of us) {
    if (gb.has(word)) continue;
    // Which of several readings is meant is told on the page, by what differs between them. All have to come from one source for that.
    const single = list.length === 1;
    const form = single ? likeItsBase(word, list[0]!, us, (base) => native.get(base)) : null;
    const known = single ? form ?? wiktionary.get(word)?.[0] ?? likeItsBase(word, list[0]!, us, (base) => wiktionary.get(base)) : null;
    const derived = [...new Set(written.get(word)!.map(withBritishI).map(americanToBritish))];
    // Few mark a weaker stress, which is no reason to give it up.
    const better = known !== null && known.replaceAll('ˌ', '') !== derived[0]!.replaceAll('ˌ', '');
    if (better) read++;
    gb.set(word, better ? [known] : derived);
  }

  correct('en-gb', gb);

  // Dictionaries often list the weak form of a function word first ("you" as "yə").
  // Learners need the full one; only articles are hardly ever said that way.
  const ARTICLES = new Set(['a', 'an', 'the']);
  for (const dict of [us, gb]) {
    for (const [word, list] of dict) {
      if (ARTICLES.has(word)) continue;
      const ordered = [...list.filter((ipa) => ipa.includes('ˈ')), ...list.filter((ipa) => !ipa.includes('ˈ'))];
      dict.set(word, withBothReadings(word, [...new Set(ordered.map((ipa) => withEvenEnding(word, ipa)))]));
    }
  }
  console.log(`en-us: ${slips.size} slips put right and ${names.size} names added by Wiktionary`);
  console.log(`en-gb: ${native.size} of Britfone, ${read} of Wiktionary or like a word they come from that differ from what is derived from en-us, as the rest is`);

  const accents = {
    'en-au': await corrected(inAccent(gb, (_word, ipa) => australian(ipa)), 'Australia'),
    'en-nz': await corrected(inAccent(gb, (_word, ipa) => newZealand(ipa)), 'New-Zealand'),
    // Of several American readings, the one that is this British one but for its accent.
    'en-sct': await corrected(inAccent(gb, (word, ipa) => us.get(word)?.map((american) => scottish(word, ipa, american)).find((found) => found !== null) ?? null), 'Scotland'),
  };
  return { 'en-us': us, 'en-gb': gb, ...accents };
}
