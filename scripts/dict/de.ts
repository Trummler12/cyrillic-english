import { readFile } from 'node:fs/promises';
import { compound } from '../../src/lang/de/compounds.ts';
import { type Dictionary, parseDictionary } from '../../src/lang/dictionary.ts';
import { wiktionaryToIpa } from './de-convert.ts';
import { type Dict, type Dictionaries, download } from './sources.ts';

const WIKTIONARY = 'https://raw.githubusercontent.com/open-dict-data/ipa-dict/972cd67dd5f96bc5660e28070cde26e3928abcd7/data/de.txt';
const FREQUENCIES = 'https://raw.githubusercontent.com/hermitdave/FrequencyWords/072bbed282316a23651aa7068c7173aa7898cf80/content/2018/de/de_full.txt';

/** Rarer words are left out, as the source has 700,000. They make up 0.03 % of running text. */
const LEAST = 2;

/** Entries with a capital that are foreign words or names, which nobody means who begins a sentence with them. */
const NO_NOUNS = new Set(
  ('die es am an im in werden werde werd allen dies hole manche per is seine aktiv ob so da was hier per wa oh ' +
  'eis eier hexen rum funk stress live orange sowieso elegant perfekt perfekte perfekten positive positiven kommende kommenden allerlei einerlei').split(' '),
);

/** Nouns whose spelling without a capital is a word that hardly anyone means, such as "daten" for going on a date. */
const ONLY_NOUNS = new Set(
  ('sommer garten gärten vorgarten daten gast käse unterricht sport fakt fakten planet uniform uniformen interview front lust viertel legende legenden ' +
  'herzog gebet beamte beamten pest kontinent kontinente brut äste ästen kästen pult sparte mappe frack obst uni tim mittagessen').split(' '),
);

/** Words with "ss" of their own. Any other is the Swiss spelling of the one with "ß", for which the source has a wrong short vowel. */
const OWN_SS = /^(?:masse|massen|busse|bussen|rassen?|russen?|schossen?|.*geschoss.*|floss|flossen?|ross|rosse[ns]?|schoss|schlossen|bossel.*|hausse.*)$/;

// Two words with the same spelling, even with the capital. Nothing near them tells reliably which it is.
const UNCLEAR = new Set('modern moderne montage montagen tenor august heroin rentier'.split(' '));

/** The usual pronunciation where the rules below would pick another one that the source has as well. */
const USUAL: Readonly<Record<string, RegExp>> = {
  tun: /^t ˈuː n$/, hab: /aː/, ist: /t$/, fünf: /n f$/, wart: /aː/, bus: /ʊ/, busse: /ʊ/, kosten: /ɔ/, kostet: /ɔ/, kostete: /ɔ/, koste: /ɔ/,
  arzt: /aː/, art: /aː/, erst: /eː/, erste: /eː/, ersten: /eː/, erster: /eː/, erstes: /eː/, fast: /a s/, geburtstag: /uː/, artikel: /iː/, untertitel: /iː/,
  rad: /aː/, tausend: /t$/, besondere: /ɘ$/, jener: /ɐ$/, jeglicher: /ɐ$/,
  gehabt: /aː/, werdet: /eː/, vorn: /ɔ/, interesse: /n t ɘ/, handeln: /a/, hallo: /ˈoː/, papa: /^p ˈa/, rom: /oː/, ach: /x/, van: /a|ɛ/, knie: /iː$/, tee: /eː/, anna: /^ˈa/, maria: /iː a$/, harry: /ɛ/, raten: /aː/, so: /oː/, hi: /iː?$|aɪ/, dorthin: /ˈɪ/, hierher: /ˈeː ɐ$/, telefon: /ˈoː/, alkohol: /^ˈa/, code: /oʊ|oː/, song: /s/, sex: /s/, sorry: /s/, story: /ʃ t|s t/,
};

const main = (ipa: string): number => ipa.split(' ').filter((p) => /[aeiouyøœɐɑɘɛɔɪʊʏʌæɜ]/.test(p)).findIndex((p) => p.startsWith('ˈ'));

/** The variants from the best to the worst; the source has them in alphabetical order. */
function ranked(word: string, variants: readonly string[]): string[] {
  const usual = USUAL[word];
  const cost = (ipa: string): number => {
    let sum = 0;
    if (usual && !usual.test(ipa)) sum += 100;
    // "Richtig" ends like "ich" in the standard language, "leben" in n even right after b.
    if (/ig(?:$|[^e])/.test(word) && / ɪ k(?! s)(?= |$)/.test(ipa)) sum += 20;
    if (/en/.test(word) && / ɘ m(?= |$)/.test(ipa) && !/em/.test(word)) sum += 20;
    // English sounds in words that have German ones as well.
    sum += 10 * (ipa.match(/æ|ʌ|ɹ|w|oʊ|eɪ|ɑː|ɜː/g)?.length ?? 0);
    // "Daran" and "worüber" are stressed there only to point at something; "unmöglich" and the like at the beginning.
    if (/^(?:da|wo|hier|hin|her|nach|vor|bis|außer|trotz)/.test(word) && main(ipa) === 0) sum += 5;
    if (/^un/.test(word) && main(ipa) !== 0) sum += 5;
    if (/^(?:über|unter|wider|hinter)/.test(word) && main(ipa) === 0) sum += 5;
    // "Käse" and "später" as in the standard language, not as in the north.
    if (/ä/.test(word) && !/e/.test(word.replace(/e(?=[mnrls]?$)/, '')) && /eː/.test(ipa)) sum += 1;
    // Syllables that are dropped in fast speech.
    return sum - 0.1 * ipa.split(' ').length;
  };
  // Some entries also have the pronunciation of longer forms, such as "anderes" for "anders".
  const shortest = variants.filter((ipa) => !variants.some((other) => ipa.startsWith(`${other} ɘ`) || ipa.startsWith(`${other} ɐ`)));
  return shortest.toSorted((a, b) => cost(a) - cost(b));
}

/** Frequent words that the source lacks, or of which one of two readings is hardly ever meant. */
const ADDED: Readonly<Record<string, string>> = {
  darum: 'd a ʁ ˈʊ m', euren: 'ˈɔɪ ʁ ɘ n', eurem: 'ˈɔɪ ʁ ɘ m', eurer: 'ˈɔɪ ʁ ɐ', eures: 'ˈɔɪ ʁ ɘ s', toilette: 't o a l ˈɛ t ɘ', zurecht: 'ts u ʁ ˈɛ ç t', beeilung: 'b ɘ ˈaɪ l ʊ ŋ',
  durchaus: 'd ʊ ʁ ç ˈaʊ s', wiederholen: 'v iː d ɐ h ˈoː l ɘ n', wiederholt: 'v iː d ɐ h ˈoː l t', wiederholte: 'v iː d ɐ h ˈoː l t ɘ', wiederholten: 'v iː d ɐ h ˈoː l t ɘ n', wiederaufbau: 'v iː d ɐ ˈaʊ f b aʊ',
};

/** "Umfahren" is either to drive around something or to run it over, depending on the stress. */
const twoVerbs = (word: string, variants: readonly string[]): boolean =>
  /^(?:um|durch|wieder)/.test(word) && new Set(variants.map(main)).size > 1;

/** Full words have a stress, also those with one syllable, for which the source leaves out the mark. */
const withStress = (ipa: string): string =>
  (/ˈ/.test(ipa) ? ipa : ipa.includes('ˌ') ? ipa.replace('ˌ', 'ˈ') : ipa.replace(/(?<=^| )(?=(?:[aeiouyøœɛɔɪʊʏʌæɐɑɜ])ː?)/, 'ˈ'));

const bare = (ipa: string): string => ipa.replaceAll('ˌ', '');

export async function german(): Promise<Dictionaries> {
  const counts = (await download(FREQUENCIES)).map((line) => line.split(' ')).map(([word, count]) => [word!, Number(count)] as const);
  const entries = new Map<string, { small?: string; capital?: string }>();
  for (const line of await download(WIKTIONARY)) {
    const [text, source] = line.split('\t');
    if (!source || !/^[A-ZÄÖÜ]?[a-zäöüß]+$/.test(text!)) continue;
    const word = text!.toLowerCase();
    const variants = [...new Set(source.split(', ').flatMap((one) => {
      const ipa = wiktionaryToIpa(one.trim());
      return ipa ? [withStress(ipa)] : [];
    }))].filter((ipa) => ipa.includes('ˈ')); // Not "pst", which has no vowel.
    if (variants.length === 0 || UNCLEAR.has(word) || twoVerbs(word, variants)) continue;
    const entry = entries.get(word) ?? {};
    entry[text === word ? 'small' : 'capital'] = ranked(word, variants)[0]!;
    entries.set(word, entry);
  }

  const all: Dict = new Map();
  for (const [word, { small, capital }] of entries) {
    if (capital && ONLY_NOUNS.has(word)) all.set(word, [capital]);
    else if (small && capital && !NO_NOUNS.has(word) && bare(small) !== bare(capital)) all.set(word, [small, `^${capital}`]);
    else all.set(word, [(NO_NOUNS.has(word) ? small : capital) ?? small ?? capital!]);
  }
  for (const [word, ipa] of Object.entries(ADDED)) all.set(word, [ipa]);
  for (const [word, list] of [...all]) {
    if (!word.includes('ß')) continue;
    const swiss = word.replaceAll('ß', 'ss');
    if (!all.has(swiss) || !OWN_SS.test(swiss)) all.set(swiss, list);
  }

  const de: Dict = new Map();
  for (const [word, count] of counts) {
    // "Daß" and "muß" are from before the reform of 1996.
    const found = all.get(word) ?? all.get(word.replaceAll('ß', 'ss'));
    if (found && count >= LEAST) de.set(word, found);
  }
  // The list hardly has any Swiss spellings.
  for (const [word, list] of [...de]) {
    const swiss = word.replaceAll('ß', 'ss');
    if (!de.has(swiss)) de.set(swiss, all.get(swiss) ?? list);
  }
  // English names and words in the same texts, such as "Marshall", which is not "mars" and "hall".
  const spoken: Dictionary = new Map([...de].map(([word, list]) => [word, list.join('|')]));
  const foreign = parseDictionary(await readFile(new URL('../../public/dict/en-us.tsv', import.meta.url), 'utf8'));
  for (const [word] of counts) if (!de.has(word) && foreign.has(word) && compound(spoken, word)) de.set(word, []);
  return { dicts: { 'de-de': de }, counts };
}
