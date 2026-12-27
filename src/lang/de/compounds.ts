import { CAPITAL, type Dictionary, withoutStress } from '../dictionary.ts';

/** The shortest part a word may be cut into. Shorter ones turn up by chance in names and foreign words. */
const SHORTEST = 4;
/** Before a part this long, a shorter word counts as well if it often begins others. */
const LONG = 5;
const SHORT_FIRST = new Set(
  'ab auf aus bei ein mit vor zu weg hin los ran rum nah not tag tee see rad tor tür hof zug bus uhr ohr öl art arm bau amt eis hut mut rot tod ton fuß gas'.split(' '),
);
const SHORT_LAST = new Set('tag rad tor tür hof weg zug bus uhr ohr öl art arm bau amt eis hut mut tod ton see tee gas'.split(' '));

/** Stressed or not, these make two verbs: "umgehen". And "hinge" is what is left of "hingehen" when cut wrongly. */
const NOT_FIRST = new Set('um durch wieder über unter hinter wider hinge'.split(' '));
/** Endings that look like words: "betret-ende", "patsch-test", "richterlich-eren". */
const NOT_LAST = /^(?:ende[mnrs]?|enden|tests?|testen?|ster|stern|eren?|este|lest|lasst|baren?|barem|barer|bares|bender|gern|ehen|ganges?|treifen|innen|igen?|l?ern|esten?r|este[mnrs]|r?ender|renden?|rende[mnrs]|ernde?|elnde?)$/;

const VOICELESS: Readonly<Record<string, string>> = { b: 'p', d: 't', ɡ: 'k', z: 's', v: 'f' };

/** How a word sounds without and with a capital. */
interface Sound {
  small: string;
  capital: string;
}

interface Reading extends Sound {
  parts: number;
}

function soundOf(dict: Dictionary, word: string): Sound | null {
  const [small, capital] = dict.get(word)?.split('|') ?? [];
  return small ? { small, capital: capital?.startsWith(CAPITAL) ? capital.slice(CAPITAL.length) : small } : null;
}

const map = ({ small, capital }: Sound, change: (ipa: string) => string): Sound => ({ small: change(small), capital: change(capital) });

/** A part that others follow, with the sound that joins it to them. */
function firstOf(dict: Dictionary, part: string): Sound | null {
  // "Eigenverb-rauch" is "Eigen-verbrauch".
  if (NOT_FIRST.has(part) || part.endsWith('verb')) return null;
  const whole = soundOf(dict, part);
  if (whole) return whole;
  if (part.length < SHORTEST) return null;
  // "Unterhaltungs-"
  const stem = part.endsWith('s') && part.length > SHORTEST && soundOf(dict, part.slice(0, -1));
  if (stem) return map(stem, (ipa) => `${ipa} s`);
  // "Sprach-", from "Sprache"
  const full = soundOf(dict, `${part}e`);
  return full?.small.endsWith(' ɘ') ? map(full, (ipa) => ipa.replace(/ ɘ$/, '').replace(/[bdɡzv]$/, (last) => VOICELESS[last]!)) : null;
}

/** The main stress of a compound is on its first part. */
const join = (first: string, rest: string): string => `${first} ${rest.replaceAll('ˌ', '').replace('ˈ', 'ˌ')}`;

function readings(dict: Dictionary, word: string, most: number): Reading[] {
  const found: Reading[] = [];
  // From the longest first part on, as "hinaus-kommen" is likelier than "hin-auskommen".
  for (let at = word.length - 2; at >= 2; at--) {
    const [start, end] = [word.slice(0, at), word.slice(at)];
    if (start.length < SHORTEST && !(SHORT_FIRST.has(start) && end.length >= LONG)) continue;
    if (NOT_LAST.test(end) || (end.length < SHORTEST && !SHORT_LAST.has(end))) continue;
    const first = firstOf(dict, start);
    if (!first) continue;
    const last = soundOf(dict, end);
    const rest: Reading[] = last ? [{ ...last, parts: 1 }] : most > 2 && !dict.has(end) ? readings(dict, end, most - 1) : [];
    for (const { small, capital, parts } of rest) {
      found.push({ small: join(first.small, small), capital: join(first.capital, capital), parts: parts + 1 });
    }
  }
  return found;
}

/**
 * The pronunciations of a word that the dictionary lacks, put together from those of its parts:
 * "Gerichtsmediziner" from "Gericht" and "Mediziner". Null if it has no such parts, or if they could
 * be cut in two ways that sound different.
 */
export function compound(dict: Dictionary, word: string): string[] | null {
  const all = readings(dict, word, 3);
  const fewest = Math.min(...all.map(({ parts }) => parts));
  const [best, ...others] = all.filter(({ parts }) => parts === fewest);
  if (!best || others.some(({ small, capital }) => withoutStress(small + capital) !== withoutStress(best.small + best.capital))) return null;
  return best.small === best.capital ? [best.small] : [best.small, CAPITAL + best.capital];
}
