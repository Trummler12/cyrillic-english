import { isVowel, parseIpa, stripStress, withoutWritten } from '../../engine/phonemes.ts';
import type { Context } from '../rules.ts';

/** Tells the pronunciations of one word apart by a sound or by stress. */
export type Sound = string | { stress: 'first' | 'later' } | { last: string } | { lastNot: string } | { without: string } | { like: RegExp };

interface Homograph {
  /** Pronunciation as a noun or adjective. */
  noun: Sound | 'unclear';
  verb: Sound;
  /** Checked first; the first match wins. With `capital`, the word also has to begin with a capital letter, "inside" the sentence if so. */
  cues?: { before?: string; after?: string; capital?: true | 'inside'; is: Sound | 'unclear' }[];
  /** Used without any cue. Left out where a guess would be wrong in more than about one of ten sentences. */
  otherwise?: Sound;
}

const set = (words: string): Set<string> => new Set(words.split(' '));

const BEFORE_VERB = set(
  "to will would can could should must may might shall cannot can't couldn't wouldn't shouldn't won't don't didn't doesn't do did does i you we they who let's i'll you'll we'll they'll he'll she'll it'll i'd you'd we'd they'd he'd she'd please help helps helped helping",
);
// "And", "or" and "that" stand before verbs too often to tell anything.
const BEFORE_NOUN = set(
  'the a an this these those my your his her its our their no any some every each another of in on at by with for from as is are was were be been being new first last own other such more most many several few all both two three four five',
);
/** An adjective by its look, which a noun or another adjective follows. */
const ADJECTIVE = /(?:al|ive|ic|ous|ed|ary|ful|less|able|ible|ian|ish|est)$/;
/** After a base form these begin its object. */
const OBJECT = set('the a an this these those my your his her its our their them it him us me several many');
const THIRD_PERSON = set('he she it who which');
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
// The defaults come from the training part of the data in docs/contributing/pronunciation-data.md; the few words it lacks follow others like them.
define(
  'abstract addict addicts combat compact compound compounds conduct confines conflict conflicts conscript console consort contents contest contests contract contracts contrast contrasts convict convicts defect defects digest discharge discount discounts escort escorts export exports extract extracts frequent impact impacts implant implants import imports incense incline insult insults interchange intrigue object objects perfect perfume permit permits pervert perverts present presents progress project projects protest protests rebel rebels record records recount refund refunds segment segments subject subjects survey surveys suspect suspects transplant transplants transport transports',
  { noun: FIRST, verb: LATER, otherwise: FIRST },
);
define('convert converts produce reject rejects', { noun: FIRST, verb: LATER, otherwise: LATER });
define(
  'attribute attributes combine construct converse decrease decreases discard exploit exploits increase increases insert invert offset overthrow refuse reset transfer transfers transform update updates upgrade upgrades',
  { noun: FIRST, verb: LATER },
);
define('upset upsets', { noun: FIRST, verb: LATER, cues: [{ before: 'is are was were be been being', is: 'unclear' }] });
define('compress invite recall recalls retard', { noun: FIRST, verb: LATER, otherwise: LATER });
define('content', {
  noun: FIRST,
  verb: LATER,
  cues: [{ after: 'with to', is: LATER }],
  otherwise: FIRST,
});

// "-ate" keeps a full vowel only in the verb.
define(
  'advocate advocates affiliate affiliates aggregate alternate appropriate approximate associate associates conglomerate conjugate degenerate delegate delegates deliberate duplicate duplicates elaborate expatriate graduate graduates intimate laminate moderate postulate predicate separate subordinate subordinates syndicate',
  { noun: { lastNot: 'eɪ' }, verb: { last: 'eɪ' }, otherwise: { lastNot: 'eɪ' } },
);
define('animate articulate consummate coordinate coordinates estimate estimates precipitate', { noun: { lastNot: 'eɪ' }, verb: { last: 'eɪ' } });
define('correlate deviate initiate isolate', { noun: { lastNot: 'eɪ' }, verb: { last: 'eɪ' }, otherwise: { last: 'eɪ' } });

// So does "-ment".
define('document fragment increment instrument ornament supplement', { noun: { lastNot: 'ɛ' }, verb: { last: 'ɛ' }, otherwise: { lastNot: 'ɛ' } });
define('implement', { noun: { lastNot: 'ɛ' }, verb: { last: 'ɛ' } });

// Voiceless ending as a noun, voiced as a verb.
define('diffuse', { noun: { last: 's' }, verb: { last: 'z' }, cues: [{ after: 'into through across', is: { last: 'z' } }] });
define('house', { noun: { last: 's' }, verb: { last: 'z' }, cues: [{ capital: 'inside', is: { last: 's' } }], otherwise: { last: 's' } });
define('abuse excuse misuse', { noun: { last: 's' }, verb: { last: 'z' }, otherwise: { last: 's' } });
define('abuses uses excuses', {
  noun: { like: /s [əɪ] z$/ },
  verb: { like: /z [əɪ] z$/ },
  cues: [
    { after: 'the a an this these it them its their', is: { like: /z [əɪ] z$/ } },
    { after: 'of for', is: { like: /s [əɪ] z$/ } },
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
    { after: 'in with at there here near on together', is: 'ɪ' },
  ],
});
define('wind', { noun: 'ɪ', verb: 'aɪ', otherwise: 'ɪ' });
define('winds', { noun: 'ɪ', verb: 'aɪ', cues: [{ before: 'it that river road which', is: 'aɪ' }], otherwise: 'ɪ' });
define('wound', {
  noun: 'uː',
  verb: 'uː',
  cues: [{ after: 'up around down', is: 'aʊ' }],
  otherwise: 'uː',
});
define('tear', { noun: 'unclear', verb: 'ɛ', cues: [{ after: 'gas duct ducts drop drops', is: 'ɪ' }, { after: 'down apart up off', is: 'ɛ' }] });
define('tears', { noun: 'ɪ', verb: 'ɛ', cues: [{ after: 'down apart up off', is: 'ɛ' }], otherwise: 'ɪ' });
define('bow', {
  noun: 'unclear',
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
// Plurals of "analysis" and "axis" against forms of "analyse" and "axe".
define('analyses diagnoses', { noun: { like: /s ˌ?iː? z$/ }, verb: { like: /(?:z [əɪi]|s [əɪ]) z$/ }, otherwise: { like: /s ˌ?iː? z$/ } });
define('axes', { noun: 'unclear', verb: { like: /[əɪ] z$/ }, cues: [{ after: 'of', is: { like: /iː z$/ } }] });

// Names that are words as well.
define('polish', {
  noun: { without: 'oʊ' },
  verb: { without: 'oʊ' },
  cues: [{ after: 'your my the it them up off', is: { without: 'oʊ' } }, { capital: true, is: 'oʊ' }],
  otherwise: { without: 'oʊ' },
});
define('reading', { noun: 'iː', verb: 'iː', cues: [{ before: 'in at near from to between', capital: true, is: 'ɛ' }, { capital: 'inside', is: 'unclear' }], otherwise: 'iː' });
define('ravel', { noun: FIRST, verb: FIRST, cues: [{ capital: true, is: LATER }], otherwise: FIRST });
define('nestle', { noun: { like: /l$/ }, verb: { like: /l$/ }, cues: [{ capital: true, is: { like: /iː$/ } }], otherwise: { like: /l$/ } });
define('celtic', { noun: { like: /^k/ }, verb: { like: /^k/ }, cues: [{ after: 'fc park football fans', is: { like: /^s/ } }, { before: 'boston glasgow', is: { like: /^s/ } }, { before: 'at for from to with', is: 'unclear' }] });

define('moped', { noun: 'ɛ', verb: { without: 'ɛ' }, otherwise: 'ɛ' });
define('buffet', { noun: { last: 'eɪ' }, verb: { like: /t$/ }, otherwise: { last: 'eɪ' } });
define('invalid', { noun: LATER, verb: LATER, otherwise: LATER });
define('resume', { noun: LATER, verb: LATER, otherwise: LATER });

const has = (list: string | undefined, word: string | undefined): boolean =>
  list !== undefined && word !== undefined && list.split(' ').includes(word);

/** Words on both sides of these do not belong together. */
const BREAK = /[.,;:!?()[\]–—]/;

function choose(entry: Homograph, { sentence, words, at }: Context): Sound | 'unclear' | undefined {
  const word = words[at]!;
  const keyAt = (i: number): string | undefined => words[i]?.key;
  const joined = (left: number, right: number): boolean =>
    left >= 0 && right < words.length && !BREAK.test(sentence.slice(words[left]!.end, words[right]!.start));
  let left = at - 1;
  // "We all use it" is said of the people, "all uses" of the word itself.
  while (left > 0 && (SKIPPED.has(keyAt(left)!) || (keyAt(left) === 'all' && SUBJECT.has(keyAt(left - 1)!)))) left--;
  const before = joined(left, at) ? keyAt(left) : undefined;
  const after = joined(at, at + 1) ? keyAt(at + 1) : undefined;

  // "Does he read", "did they lead": a question takes the plain verb.
  // In "we'll do it live", "it" is an object, so there the question has to begin the sentence.
  const opens = before !== 'it' || left === 1 || QUESTION.has(keyAt(left - 2) ?? '');
  if (before !== undefined && SUBJECT.has(before) && AUXILIARY.has(keyAt(left - 1) ?? '') && opens) return entry.verb;
  const capital = /^[A-Z][a-z]/.test(word.text);
  for (const cue of entry.cues ?? []) {
    if (cue.capital && (!capital || (cue.capital === 'inside' && at === 0))) continue;
    if ((cue.capital && !cue.before && !cue.after) || has(cue.before, before) || has(cue.after, after)) return cue.is;
  }
  if (before !== undefined) {
    if (BEFORE_VERB.has(before) || (word.key.endsWith('s') && THIRD_PERSON.has(before))) return entry.verb;
    if (BEFORE_NOUN.has(before) || before.endsWith("'s")) return entry.noun;
  }
  if (after === 'of') return entry.noun;
  if (after !== undefined && OBJECT.has(after)) return entry.verb;
  if (before !== undefined && ADJECTIVE.test(before)) return entry.noun;
  return entry.otherwise;
}

/** The sounds that the rules above name, as other accents have them. No two readings of a word come to sound the same by that. */
const IN_ACCENTS: Readonly<Record<string, readonly string[]>> = {
  oʊ: ['əʊ', 'əw', 'ɐw', 'o'], eɪ: ['æj', 'e'], aɪ: ['ɑj', 'ʌj'], aʊ: ['æw', 'ʌw'], ɛ: ['e', 'eː'], ɪ: ['ə', 'i'], ʌ: ['ɐ'], 'iː': ['i'], 'uː': ['ʉː', 'ʉ'],
};
/** The halves of a diphthong, which accents may have apart. */
const HALVES = /(?<=[æɑʌəɐ]) (?=[jw](?: |$))(?!. [ˈˌ]?[aeiouæɑɒɔəɛɜɪʊʌɐʉø])/g;

/** Whether it is a vowel, or both halves of a diphthong. */
const isSyllable = (phoneme: string): boolean => isVowel(phoneme) || /[æɑʌəɐ][jw]$/.test(phoneme);

export function matches(ipa: string, sound: Sound): boolean {
  const phonemes = parseIpa(withoutWritten(ipa).replaceAll(HALVES, ''));
  const plain = phonemes.map(stripStress);
  // Those without an r add a schwa where it was.
  const same = (p: string, wanted: string): boolean =>
    p === wanted || p === `${wanted}ə` || (IN_ACCENTS[wanted]?.includes(p) ?? false);

  if (typeof sound === 'string') return plain.some((p) => same(p, sound));
  if ('stress' in sound) {
    const vowels = phonemes.filter(isSyllable);
    const main = vowels.findIndex((v) => v.startsWith('ˈ'));
    return sound.stress === 'first' ? main === 0 : main > 0;
  }
  if ('like' in sound) return sound.like.test(withoutWritten(ipa));
  if ('without' in sound) return !plain.some((p) => same(p, sound.without));
  const wanted = 'last' in sound ? sound.last : sound.lastNot;
  const pool = isVowel(wanted) ? plain.filter(isSyllable) : plain;
  const found = same(pool.at(-1) ?? '', wanted);
  return 'last' in sound ? found : !found;
}

export const isHomograph = (word: string): boolean => HOMOGRAPHS.has(word);
/** The sounds that tell the readings of a word apart. */
export function soundsOf(word: string): Sound[] {
  const entry = HOMOGRAPHS.get(word);
  return entry ? [entry.noun, entry.verb].filter((sound) => sound !== 'unclear') : [];
}
/** Whether the dictionary has each reading that the rules can ask for. */
export function isResolvable(word: string, variants: readonly string[]): boolean {
  return soundsOf(word).every((sound) => variants.some((ipa) => matches(ipa, sound)));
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
  if (sound === undefined || sound === 'unclear') return null;
  return variants.find((ipa) => matches(ipa, sound)) ?? null;
}
