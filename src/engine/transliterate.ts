import { parseIpa } from './phonemes.ts';
import { distance, isGlide, isVowelLike, type Segment, softening, toSegments } from './phonetics.ts';
import { ONSET, type Grapheme, type Position, type ScriptPack } from './script-pack.ts';

export interface Transliteration {
  text: string;
  /** How well the spelling sounds like the word, from 0 to 1. */
  match: number;
}

export type Transliterator = (ipa: string) => Transliteration | null;

/** What letters are worth, in the unit of the costs below. A letter that is not listed is worth nothing. */
export type Worth = Readonly<Record<string, number>>;
/**
 * Prepares the search for the spelling that sounds closest, after taking off what its letters are worth.
 * It holds the slow part and depends on no setting, so it can be kept when they change.
 */
export type Speller = ((worth?: Worth) => Transliterator) & Partial<Pick<ScriptPack, 'lang' | 'lengthens'>>;

// Prefers one letter over two that sound the same.
const LETTER_COST = 1e-6;
// Far too little to change a match, but more than rounding does.
const UNUSUAL_COST = 1e-9;
/** The same amounts, added in another order, give sums that differ by less than this. Of equal ways, the first one found stays. */
const ROUNDING = 1e-12;
const ACUTE = '\u0301';

export function createTransliterator(pack: ScriptPack): Transliterator {
  // Running text repeats a small set of words over and over.
  return cached(createSpeller(pack)());
}

/** Keeps the results. The first argument has to tell all different calls apart. */
export function cached<Rest extends unknown[], Result>(work: (key: string, ...rest: Rest) => Result): (key: string, ...rest: Rest) => Result {
  const known = new Map<string, Result>();
  return (key, ...rest) => {
    let result = known.get(key);
    if (result === undefined) known.set(key, (result = work(key, ...rest)));
    return result;
  };
}

interface Option {
  grapheme: Grapheme;
  leaves: Position;
  kind: string;
  /** The letters, with a mark if they stand for the stressed vowel. */
  text: string;
  vowels: number;
  cost: number;
}

interface Way {
  text: string;
  /** How many vowels with a syllable of their own it has. */
  vowels: number;
  cost: number;
  /** The cost less what the letters are worth. */
  rank: number;
}

interface Step extends Way {
  leaves: Position;
}

export function createSpeller(pack: ScriptPack): Speller {
  // Where the source has a soft consonant, such a vowel changes nothing.
  const all = pack.graphemes.flatMap((grapheme) => (grapheme.softens ? [grapheme, { ...grapheme, softens: false, sounds: `ʲ ${grapheme.sounds}` }] : [grapheme]));
  const graphemes = all.map((grapheme) => {
    const sounds = grapheme.sounds.split(' ');
    const leaves: Position = grapheme.leaves ?? (isVowelLike(sounds.at(-1)!) ? 'vowel' : 'consonant');
    // Letters of one kind can stand in the same places and are followed by the same ones.
    const { after, notAfter, atEnd, notAtEnd } = grapheme;
    return { grapheme, sounds, leaves, kind: [after, notAfter, atEnd, notAtEnd, leaves].join(';') };
  });
  const byLength = Map.groupBy(graphemes, ({ sounds }) => sounds.length);
  const lengths = [...byLength.keys()];
  const softBeforeI = new Set(graphemes.flatMap(({ sounds: [first, second, third] }) => (
    second === 'i' && 'ɲʎcɟ'.includes(first!) ? [first!] : second === 'ʲ' && third === 'i' ? [`${first}ʲ`] : [])));

  // Comparing sounds is the slow part, and words share most of their short runs of sounds. Each length
  // is looked up by itself, as runs that are longer than needed would hardly ever come up again.
  const optionsFor = cached((_key, covered: readonly Segment[]): Option[] => cheapest(byLength.get(covered.length)!.flatMap(({ grapheme, sounds, leaves, kind }) => {
    if (sounds.some((sound, k) => EXACT.has(sound) && sound !== covered[k]!.sound)) return [];
    const vowel = covered.find(({ sound }) => isVowelLike(sound) && !isGlide(sound));
    if (grapheme.held && !covered[0]!.twin) return [];
    if (grapheme.strict && sounds.some((sound, k) => isWhole(sound) && !isWhole(covered[k]!.sound))) return [];
    if (grapheme.full && isGlide(covered.at(-1)!.sound)) return [];
    // A j can be the end of a stressed diphthong and still begin the next syllable, as in "fire".
    if (grapheme.unstressed && covered.some(({ stressed, sound }) => stressed && !isGlide(sound))) return [];
    if (grapheme.length && (vowel?.long ? 'long' : 'short') !== grapheme.length) return [];
    // Squares make one wrong sound weigh more than several slightly shifted ones.
    const cost =
      sounds.reduce((sum, sound, k) => sum + distance(sound, covered[k]!.sound) ** 2, 0) +
      (grapheme.softens ? softening(covered[0]!.sound) ** 2 : 0) +
      (grapheme.penalty ?? 0) ** 2 +
      UNUSUAL_COST * (grapheme.unusual ?? 0) +
      LETTER_COST * grapheme.text.length;
    const text = pack.accented && covered.some(({ main }) => main) ? grapheme.text + ACUTE : grapheme.text;
    const vowels = !grapheme.joins && sounds.some(isVowelLike) ? 1 : 0;
    return [{ grapheme, leaves, kind, text, vowels, cost }];
  })));

  /** Where rare letters are not favoured, only the closest of each kind can win. Syllables are many, so this saves most of the work. */
  function cheapest(options: Option[]): Option[] {
    if (!pack.distinct) return options;
    const best = new Map<string, Option>();
    for (const option of options) {
      if (option.cost + ROUNDING < (best.get(option.kind)?.cost ?? Infinity)) best.set(option.kind, option);
    }
    return [...best.values()];
  }

  const { doubled } = pack;
  const staysDouble = (twin: NonNullable<Segment['twin']>): boolean => !doubled || (doubled === 'nasals' ? twin === 'nasal' : doubled === 'single' && twin !== 'affricate');

  const leading = pack.leading ?? '';
  const moved = leading && new RegExp(`\\${ONSET}([^${ONSET}${leading}]*)([${leading}]?)`, 'g');

  // Where a long sound is written with two letters, the same one before or after it would make three, as in the German "Unterart".
  const long = new Set(pack.graphemes.flatMap(({ text, length }) => (length === 'long' && /^(\p{L})\1$/u.exec(text)?.[1]) || []));
  const tripled = long.size > 0 && new RegExp(`([${[...long].join('')}])\\1{2,}`, 'gu');

  const rewrites = pack.rewrites?.map(([pattern, replacement]) => [new RegExp(pattern, 'gu'), replacement] as const) ?? [];

  /** The spelling as it is written: with the mark for stress only where there is a choice, the letters for the end of a word, and those of a Korean syllable as one. */
  function finish(text: string, vowels: number): string {
    if (tripled) text = text.replace(tripled, '$1$1');
    for (const [pattern, replacement] of rewrites) text = text.replace(pattern, replacement);
    let result = (moved ? text.replace(moved, '$2$1') : text).normalize('NFC');
    if (pack.accented) {
      result = vowels < 2 ? text.replaceAll(ACUTE, '')
        // A mark on the first of two vowels tells already that they are read apart.
        : text.replace(`${ACUTE}ϊ`, `${ACUTE}ι`).normalize('NFC');
    }
    const last = pack.finals?.[result.at(-1)!];
    return last ? result.slice(0, -1) + last : result;
  }

  const speller: Speller = (worth = {}) => {
    // Of the letters that can come next for a run of sounds, only the best of each kind can be part of the best spelling.
    const stepsFor = cached((key, position: Position, run: readonly Segment[], last: boolean): Step[] => {
      const steps = new Map<string, Step>();
      for (const { grapheme, leaves, text, vowels, cost } of optionsFor(key.slice(key.indexOf(' ') + 1), run)) {
        if (!allowed(grapheme, position) || (last ? grapheme.notAtEnd : grapheme.atEnd)) continue;
        const rank = cost - [...grapheme.text].reduce((sum, letter) => sum + (worth[letter] ?? 0), 0);
        if (rank + ROUNDING < (steps.get(leaves)?.rank ?? Infinity)) steps.set(leaves, { text, vowels, cost, rank, leaves });
      }
      return [...steps.values()];
    });

    return (ipa) => {
      const segments = toSegments(parseIpa(ipa), softBeforeI, pack).filter(({ twin }) => !twin || staysDouble(twin));
      const names = segments.map(({ sound, stressed, main, long, twin }) => sound + (twin ? '+' : '') + (main ? "'" : stressed ? ',' : '') + (long ? ':' : ''));
      // The best way to each point, one for every kind of letter that can precede it.
      const best = Array.from({ length: segments.length + 1 }, () => new Map<Position, Way>());
      best[0]!.set('start', { text: '', vowels: 0, cost: 0, rank: 0 });

      for (let i = 0; i < segments.length; i++) {
        if (best[i]!.size === 0) continue;
        for (const length of lengths) {
          const ways = best[i + length];
          if (!ways) continue;
          const run = segments.slice(i, i + length);
          const last = i + length === segments.length;
          const name = names.slice(i, i + length).join(' ');
          for (const [position, base] of best[i]!) {
            for (const { text, vowels, cost, rank, leaves } of stepsFor(`${position}${last ? '$' : ''} ${name}`, position, run, last)) {
              if (base.rank + rank + ROUNDING < (ways.get(leaves)?.rank ?? Infinity)) {
                ways.set(leaves, { text: base.text + text, vowels: base.vowels + vowels, cost: base.cost + cost, rank: base.rank + rank });
              }
            }
          }
        }
      }

      const done = [...best[segments.length]!.values()].reduce<Way | undefined>((least, way) => (least && least.rank <= way.rank + ROUNDING ? least : way), undefined);
      if (!done || segments.length === 0) return null;
      return { text: finish(done.text, done.vowels), match: 1 - Math.sqrt(done.cost / segments.length) };
    };
  };
  return Object.assign(speller, { lang: pack.lang, lengthens: pack.lengthens });
}

/** Letters for these stand for nothing else: a "ть" is no t, however rare its ь. */
export const EXACT: ReadonlySet<string> = new Set(['ʲ', 'ʝ', 'ɴ', 'ɲ', 'ʎ', 'c', 'ɟ', 'ɯ']);

const isWhole = (sound: string): boolean => isGlide(sound) || sound.endsWith('\u0361');

const allowed = ({ after, notAfter }: Grapheme, position: Position): boolean =>
  (!after || after.includes(position)) && !notAfter?.includes(position);

export interface Spelling extends Transliteration {
  script: string;
  /** The language whose capitals it has. */
  lang?: string;
}

/** Spells a word in the first of several scripts that matches it well enough. */
export function spellInFirst(
  scripts: readonly { id: string; lang?: string; transliterate: Transliterator; minMatch: number }[],
): (ipa: string) => Spelling | null {
  return (ipa) => {
    for (const { id, lang, transliterate, minMatch } of scripts) {
      const result = transliterate(ipa);
      if (result && result.match >= minMatch / 100) return { ...result, script: id, lang };
    }
    return null;
  };
}

/** Carries "Word" and "WORD" over to the new spelling. */
export function matchCase(original: string, text: string, lang = 'el'): string {
  // Georgian has capitals in Unicode, but never at the beginning of a word or sentence.
  if (/^\p{Script=Georgian}/u.test(text)) return text;
  // Greek drops the marks for stress in capitals, and the capital of a Turkish i is an İ.
  if (original.length > 1 && original === original.toUpperCase()) return text.toLocaleUpperCase(lang);
  // The same for "l'Italia", which becomes one word.
  if (/(?:^|['’])\p{Lu}/u.test(original)) return (text.startsWith('i') ? 'i'.toLocaleUpperCase(lang) : text.charAt(0).toUpperCase()) + text.slice(1);
  return text;
}
