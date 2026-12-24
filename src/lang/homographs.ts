import { isVowel, parseIpa, stripStress } from '../engine/phonemes.ts';

/** Words around a homograph, lower-cased; `at` is the index of the homograph. */
export interface Context {
  words: readonly string[];
  at: number;
}

/** Tells the pronunciations of one word apart by a sound or by stress. */
type Sound = string | { stress: 'first' | 'later' } | { last: string } | { lastNot: string } | { ending: RegExp };

interface Homograph {
  /** Pronunciation as a noun or adjective. */
  noun: Sound;
  verb: Sound;
  /** Checked first; the first match wins. */
  cues?: { before?: string; after?: string; is: Sound | 'unclear' }[];
  /** Used without any cue. Left out where a guess would be wrong too often. */
  otherwise?: Sound;
}

const set = (words: string): Set<string> => new Set(words.split(' '));

const BEFORE_VERB = set(
  "to will would can could should must may might shall cannot can't couldn't wouldn't shouldn't won't don't didn't doesn't do did does i you we they who let's i'll you'll we'll they'll he'll she'll it'll i'd you'd we'd they'd he'd she'd please",
);
const BEFORE_NOUN = set(
  'the a an this that these those my your his her its our their no any some every each another of in on at by with for from as and or new first last own other such more most many several few all both two three four five',
);
const SUBJECT = set('i you we they he she it who');
const AUXILIARY = set(
  "do does did will would can could should must may might shall don't doesn't didn't won't wouldn't can't couldn't shouldn't",
);
const QUESTION = set('what why how when where who which');
const SKIPPED = set('not also already always never just still often only really then now ever even first both');

const FIRST: Sound = { stress: 'first' };
const LATER: Sound = { stress: 'later' };

const HOMOGRAPHS = new Map<string, Homograph>();
const define = (words: string, entry: Homograph): void => {
  for (const word of words.split(' ')) HOMOGRAPHS.set(word, entry);
};

// Stress on the first syllable as a noun, on a later one as a verb.
define(
  'conduct conflict conflicts contest contests contract contracts contrast contrasts export exports extract extracts import imports insult insults object objects permit permits progress project projects protest protests rebel rebels record records refund refunds segment segments subject subjects suspect suspects transport transports escort escorts',
  { noun: FIRST, verb: LATER, otherwise: FIRST },
);
define('convert converts produce reject rejects', { noun: FIRST, verb: LATER, otherwise: LATER });
define('decrease decreases increase increases', { noun: FIRST, verb: LATER });
define('present presents', { noun: FIRST, verb: LATER, otherwise: FIRST });
define('perfect', { noun: FIRST, verb: LATER, otherwise: FIRST });
define('content', {
  noun: FIRST,
  verb: LATER,
  cues: [{ after: 'with to', is: LATER }],
  otherwise: FIRST,
});

// "-ate" keeps a full vowel only in the verb.
define(
  'advocate advocates alternate appropriate approximate articulate associate associates coordinate coordinates delegate delegates deliberate duplicate duplicates elaborate estimate estimates graduate graduates intimate moderate separate subordinate',
  { noun: { lastNot: 'eɪ' }, verb: { last: 'eɪ' } },
);

// Voiceless ending as a noun, voiced as a verb.
define('abuse excuse', { noun: { last: 's' }, verb: { last: 'z' } });
define('uses excuses', {
  noun: { ending: /s [əɪ] z$/ },
  verb: { ending: /z [əɪ] z$/ },
  cues: [
    { before: 'he she it who which that', is: { ending: /z [əɪ] z$/ } },
    { after: 'the a an this these it them its their', is: { ending: /z [əɪ] z$/ } },
    { after: 'of for', is: { ending: /s [əɪ] z$/ } },
  ],
});
define('use', { noun: { last: 's' }, verb: { last: 'z' }, cues: [{ after: 'of', is: { last: 's' } }] });
define('close', {
  noun: { last: 's' },
  verb: { last: 'z' },
  cues: [
    { after: 'to friend friends enough by together attention relationship contact proximity', is: { last: 's' } },
    { before: 'very so too how is was are were be been came come', is: { last: 's' } },
    { after: 'the a your this it down', is: { last: 'z' } },
  ],
});

define('read', {
  noun: 'iː',
  verb: 'iː',
  cues: [
    { before: "have has had having i've you've we've they've was were is are be been being he she it", is: 'ɛ' },
    // Present and past are spelled alike.
    { before: 'i you we they who', is: 'unclear' },
  ],
});
define('lead', {
  noun: 'iː',
  verb: 'iː',
  cues: [
    { after: 'pipe pipes paint poisoning bullet bullets acid battery batteries pencil glass ore oxide exposure levels zinc', is: 'ɛ' },
    { before: 'molten tetraethyl zinc copper tin', is: 'ɛ' },
  ],
  otherwise: 'iː',
});
define('live', {
  noun: 'aɪ',
  verb: 'ɪ',
  cues: [
    { after: 'music show shows performance performances album albums concert concerts broadcast broadcasts stream streams tv television version recording recordings audience action event events coverage band', is: 'aɪ' },
    { after: 'in with at there here together near among alone without', is: 'ɪ' },
    { before: 'went broadcast performed recorded streamed go going', is: 'aɪ' },
    { before: 'people and where that', is: 'ɪ' },
  ],
});
define('lives', {
  noun: 'aɪ',
  verb: 'ɪ',
  cues: [
    { before: 'he she who it currently now', is: 'ɪ' },
    { after: 'in with at there here near', is: 'ɪ' },
  ],
  otherwise: 'aɪ',
});
define('wind', { noun: 'ɪ', verb: 'aɪ', otherwise: 'ɪ' });
define('winds', { noun: 'ɪ', verb: 'aɪ', cues: [{ before: 'it that river road which', is: 'aɪ' }], otherwise: 'ɪ' });
define('wound', {
  noun: 'uː',
  verb: 'uː',
  cues: [{ after: 'up around down', is: 'aʊ' }],
  otherwise: 'uː',
});
define('tear', { noun: 'ɪ', verb: 'ɛ', cues: [{ after: 'gas duct ducts drop drops', is: 'ɪ' }, { after: 'down apart up off', is: 'ɛ' }] });
define('tears', { noun: 'ɪ', verb: 'ɛ', cues: [{ after: 'down apart up off', is: 'ɛ' }], otherwise: 'ɪ' });
define('bow', {
  noun: 'oʊ',
  verb: 'aʊ',
  cues: [
    { after: 'tie ties and string', is: 'oʊ' },
    { after: 'to down before', is: 'aʊ' },
  ],
});
define('sow', { noun: 'aʊ', verb: 'oʊ' });
define('bass', { noun: 'eɪ', verb: 'eɪ', cues: [{ after: 'fishing', is: 'æ' }], otherwise: 'eɪ' });
define('desert', { noun: FIRST, verb: LATER, otherwise: FIRST });
define('minute', { noun: FIRST, verb: FIRST, otherwise: FIRST });
define('dove', { noun: 'ʌ', verb: 'oʊ', otherwise: 'ʌ' });
define('invalid', { noun: LATER, verb: LATER, otherwise: LATER });
define('resume', { noun: LATER, verb: LATER, otherwise: LATER });

const has = (list: string | undefined, word: string | undefined): boolean =>
  list !== undefined && word !== undefined && list.split(' ').includes(word);

function choose(entry: Homograph, { words, at }: Context): Sound | undefined {
  let left = at - 1;
  while (left > 0 && SKIPPED.has(words[left]!)) left--;
  const before = words[left];
  const after = words[at + 1];

  // "Does he read", "did they lead": a question takes the plain verb.
  // In "we'll do it live", "it" is an object, so there the question has to begin the sentence.
  const opens = before !== 'it' || left === 1 || QUESTION.has(words[left - 2] ?? '');
  if (before !== undefined && SUBJECT.has(before) && AUXILIARY.has(words[left - 1] ?? '') && opens) return entry.verb;
  for (const cue of entry.cues ?? []) {
    if (has(cue.before, before) || has(cue.after, after)) return cue.is === 'unclear' ? undefined : cue.is;
  }
  if (before !== undefined && BEFORE_VERB.has(before)) return entry.verb;
  if (before !== undefined && BEFORE_NOUN.has(before)) return entry.noun;
  return entry.otherwise;
}

function matches(ipa: string, sound: Sound): boolean {
  const phonemes = parseIpa(ipa);
  const plain = phonemes.map(stripStress);
  // British transcriptions write oʊ as əʊ and add a schwa before a former r.
  const same = (p: string, wanted: string): boolean =>
    p === wanted || (wanted === 'oʊ' && p === 'əʊ') || p === `${wanted}ə`;

  if (typeof sound === 'string') return plain.some((p) => same(p, sound));
  if ('stress' in sound) {
    const vowels = phonemes.filter(isVowel);
    const main = vowels.findIndex((v) => v.startsWith('ˈ'));
    return sound.stress === 'first' ? main === 0 : main > 0;
  }
  if ('ending' in sound) return sound.ending.test(ipa);
  const wanted = 'last' in sound ? sound.last : sound.lastNot;
  const pool = isVowel(wanted) ? plain.filter(isVowel) : plain;
  const found = pool.at(-1) === wanted;
  return 'last' in sound ? found : !found;
}

export const isHomograph = (word: string): boolean => HOMOGRAPHS.has(word);
/** Whether the dictionary has each reading that the rules can ask for. */
export function isResolvable(word: string, variants: readonly string[]): boolean {
  const { noun, verb } = HOMOGRAPHS.get(word)!;
  return [noun, verb].every((sound) => variants.some((ipa) => matches(ipa, sound)));
}
export const homographWords = (): string[] => [...HOMOGRAPHS.keys()];

/**
 * Picks the pronunciation that fits the sentence. Returns null when the context
 * does not settle it: a skipped word is better than a wrongly taught one.
 */
export function pickPronunciation(word: string, variants: readonly string[], context: Context): string | null {
  const entry = HOMOGRAPHS.get(word);
  if (!entry) return variants[0] ?? null;
  const sound = choose(entry, context);
  if (sound === undefined) return null;
  return variants.find((ipa) => matches(ipa, sound)) ?? null;
}
