import type { Grapheme, Position, ScriptPack } from '../script-pack.ts';

// Each consonant of Khmer belongs to one of two series, and most signs for vowels are read in two ways, by the series of
// the consonant before: ា is "a" in the first, ី is "i" in the second. Nearly every sound has a letter in both, or one with
// a mark that moves it to the other, so that the vowel decides which letter is written: "កា", but "គី".

/** After consonants of the first and of the second series, and after those that have no form for the second. */
const FIRST: Position = '~first';
const SECOND: Position = '~second';
const ONLY_FIRST: Position = '~only-first';
/** A vowel that can end the syllable or have a consonant after it. */
const OPEN: Position = '~open';
/** One that needs a consonant after it; the same with a mark that makes it short: "អ៊ីរ៉ាក់". */
const NEEDS: Position = '~needs';
const SHORT: Position = '~short';
/** After the last consonant of a syllable, or a vowel that takes none. */
const CLOSED: Position = '~closed';
/** Where the next syllable can begin. */
const DONE: Position[] = ['start', OPEN, CLOSED];

const UNDER = '្';
/** Written, but not read: "ឡុងដ៍". */
const SILENT = '៍';

type Limits = Partial<Grapheme>;
const first = (text: string, sounds: string, leaves: Position, penalty = 0): Grapheme => ({ text, sounds, after: DONE, leaves, notAtEnd: true, strict: true, penalty });
/** A sound with its letters of the first and the second series. */
const onset = (one: string, two: string | null, sounds: string, penalty = 0): Grapheme[] => (
  two ? [first(one, sounds, FIRST, penalty), first(two, sounds, SECOND, penalty)] : [first(one, sounds, ONLY_FIRST, penalty)]);

/** p, t and k, which can also stand below a ស. */
const STOPS = [['p', 'ប', 'ព'], ['t', 'ត', 'ទ'], ['k', 'ក', 'គ']] as const;
/** Those that can stand below another consonant, which then decides the series. */
const BELOW = [['r', 'រ'], ['l', 'ល'], ['w', 'វ'], ['v', 'វ'], ['j', 'យ']] as const;

const onsets: Grapheme[] = [
  ...onset('ក', 'គ', 'k'), ...onset('ត', 'ទ', 't'), ...onset('ប៉', 'ភ', 'p'), ...onset('ប', 'ប៊', 'b'), ...onset('ដ', 'ឌ', 'd'),
  ...onset('ស', 'ស៊', 's'), ...onset('ហ', 'ហ៊', 'h'), ...onset('ឆ', 'ឈ', 't͡ ʃ'), ...onset('ច', 'ជ', 'd͡ ʒ', 0.1),
  ...onset('ម៉', 'ម', 'm'), ...onset('ណ', 'ន', 'n'), ...onset('ឡ', 'ល', 'l'), ...onset('រ៉', 'រ', 'r'), ...onset('យ៉', 'យ', 'j'), ...onset('វ៉', 'វ', 'v'), ...onset('វ៉', 'វ', 'w'),
  // Two letters for sounds from abroad: "ហ្គូហ្គល", "កាហ្វេ", "ភីហ្សា".
  ...onset('ហ្គ', 'ហ្គ៊', 'ɡ'), ...onset('ហ្វ', 'ហ្វ៊', 'f'), ...onset('ហ្ស', 'ហ្ស៊', 'z'), ...onset('ហ្ស', 'ហ្ស៊', 'ʒ', 0.1),
  ...onset('ស', 'ស៊', 'ʃ', 0.2), ...onset('ស', 'ស៊', 't͡ s', 0.2), ...onset('ថ', 'ធ', 'θ', 0.2), ...onset('ដ', 'ឌ', 'ð', 0.25), ...onset('ខ', 'ឃ', 'x', 0.2),

  ...BELOW.flatMap(([sound, below]) => {
    const j = sound === 'j';
    return [
      ...STOPS.flatMap(([stop, one, two]) => [
        ...onset(one + UNDER + below, two + UNDER + below, `${stop} ${sound}`), ...(j ? [] : onset(`ស${UNDER}${one}${UNDER}${below}`, `ស${UNDER}${two}${UNDER}${below}`, `s ${stop} ${sound}`)),
        ...(j ? [] : onset(`ស${UNDER}${one}${UNDER}${below}`, `ស${UNDER}${two}${UNDER}${below}`, `ʃ ${stop} ${sound}`, 0.2)),
      ]),
      ...onset(`ដ${UNDER}${below}`, `ឌ${UNDER}${below}`, `d ${sound}`), ...onset(`ថ${UNDER}${below}`, `ធ${UNDER}${below}`, `θ ${sound}`, 0.2),
      ...onset(`ប${UNDER}${below}`, null, `b ${sound}`), ...onset(`ហ្គ${UNDER}${below}`, null, `ɡ ${sound}`), ...onset(`ហ្វ${UNDER}${below}`, null, `f ${sound}`),
      ...onset(`ស${UNDER}${below}`, null, `s ${sound}`), ...onset(`ស${UNDER}${below}`, null, `ʃ ${sound}`, 0.2), ...onset(`ស${UNDER}${below}`, null, `t͡ s ${sound}`, 0.2),
      // As in "ន្យូ": these letters are of the second series by themselves.
      ...(j ? [['ម', 'm'], ['ន', 'n'], ['វ', 'v']].map(([text, sounds]) => first(`${text}${UNDER}យ`, `${sounds} j`, SECOND)) : []),
    ];
  }),
  ...STOPS.flatMap(([stop, one, two]) => [
    ...onset(`ស${UNDER}${one}`, `ស${UNDER}${two}`, `s ${stop}`), ...onset(`ស${UNDER}${one}`, `ស${UNDER}${two}`, `ʃ ${stop}`, 0.2),
  ]),
  ...[['ម', 'm'], ['ន', 'n']].flatMap(([below, sound]) => [...onset(`ស${UNDER}${below}`, null, `s ${sound}`), ...onset(`ស${UNDER}${below}`, null, `ʃ ${sound}`, 0.2)]),
  ...onset('ហ្វ', 'ហ្វ៊', 'p f', 0.25),
];

const vowelIn = (series: Position, holder: string) => (text: string, sounds: string, leaves: Position = OPEN, limits: Limits = {}): Grapheme[] => {
  const one: Grapheme = { text, sounds, after: [series], leaves, full: true, strict: true, ...(leaves === NEEDS || leaves === SHORT ? { notAtEnd: true } : {}), ...limits };
  return [
    one, { ...one, text: holder + text, after: ['start'] },
    // A syllable rather begins with a consonant: "ស៊ីទី".
    { ...one, text: holder + text, after: [OPEN, CLOSED], penalty: (one.penalty ?? 0) + 0.02 },
    { ...one, after: [ONLY_FIRST], penalty: (one.penalty ?? 0) + (series === FIRST ? 0 : 0.15) },
  ];
};
/** Without a consonant, អ holds its place. */
const one = vowelIn(FIRST, 'អ');
const two = vowelIn(SECOND, 'អ៊');

const GLIDE: Limits = { full: false };
/** An r after a vowel is written at the end of a word, but not heard, and left out within one: "ដាណឺម៉ាក". British has none there. */
const withR = (vowel: typeof one, text: string, sounds: readonly string[], limits: Limits = {}): Grapheme[] => sounds.flatMap((sound) => {
  const rest: Limits = { penalty: sound.endsWith('r') ? 0.25 : 0.2, except: sound.endsWith('r') ? ['en'] : ['en-gb'], ...limits };
  return [...vowel(`${text}រ`, sound, CLOSED, { ...rest, atEnd: true }), ...vowel(text, sound, text ? OPEN : NEEDS, { ...rest, notAtEnd: true })];
});

const vowels: Grapheme[] = [
  ...one('ា', 'a', SHORT, { length: 'short' }), ...one('ា', 'a', OPEN, { length: 'short', penalty: 0.01 }), ...one('ា', 'a', OPEN, { length: 'long' }),
  ...one('ា', 'ʌ', SHORT, { penalty: 0.15 }), ...one('ា', 'ʌ', OPEN, { penalty: 0.16 }),
  ...one('ែ', 'æ', OPEN, { penalty: 0.05 }), ...two('ែ', 'ɛ'), ...one('េ', 'e'), ...one('េ', 'e j', OPEN, { ...GLIDE, only: ['en'] }),
  ...two('ិ', 'ɪ', NEEDS), ...two('ី', 'ɪ', OPEN, { penalty: 0.01 }), ...two('ី', 'i'),
  ...two('ុ', 'ʊ', NEEDS), ...two('ូ', 'ʊ', OPEN, { penalty: 0.01 }), ...two('ូ', 'u'),
  ...one('ូ', 'o'), ...one('ូ', 'o w', OPEN, { ...GLIDE, only: ['en', 'pt'] }), ...one('ូ', 'ɞ w', OPEN, { ...GLIDE, penalty: 0.1 }),
  // The vowel that a consonant of the first series has by itself: "ហត់". At the end of a syllable, it could be taken for the last consonant of the one before.
  ...one('', 'ɔ', SHORT, { length: 'short' }), ...one('', 'ɔ', NEEDS, { length: 'long' }), ...one('ោ', 'ɔ', OPEN, { penalty: 0.1 }),
  // As in "កាណាដា". British has the same sound for "-er".
  ...one('ា', 'ə', OPEN, { only: ['en-us'], atEnd: true, penalty: 0.08 }).filter(({ after }) => !after!.includes('start')),
  ...two('ើ', 'ɤ'), ...two('ើ', 'ø', OPEN, { penalty: 0.2 }), ...two('ឹ', 'ɯ', NEEDS), ...two('ឺ', 'ɯ', OPEN, { penalty: 0.01 }), ...two('ុយ', 'y', CLOSED, { penalty: 0.2 }),
  ...one('ៃ', 'a j', CLOSED, GLIDE), ...one('ៅ', 'a w', CLOSED, GLIDE),
  ...two('ៀ', 'i ə', OPEN, { penalty: 0.1 }), ...two('ួ', 'u ə', OPEN, { penalty: 0.1 }),

  // The usual form of "-er", as in "កុំព្យូទ័រ".
  ...two('័រ', 'ə ɹ', CLOSED, { atEnd: true, penalty: 0.2, except: ['en-gb'] }),
  ...withR(one, 'ា', ['ɑ ɹ', 'a r']), ...withR(one, '', ['ɔ ɹ', 'ɔ r']), ...withR(two, 'ើ', ['ɜ ɹ']), ...two('ើ', 'ə ɹ', OPEN, { notAtEnd: true, penalty: 0.2, except: ['en-gb'] }),
  ...withR(two, 'ែ', ['ɛ ɹ', 'ɛ r']),
  // Not after another vowel, where it would swallow the l of "child".
  ...withR(two, 'ៀ', ['i ɹ', 'ɪ ɹ']).filter(({ after }) => !after!.includes(OPEN)), ...withR(two, 'ួ', ['u ɹ', 'ʊ ɹ']),
  ...one('ៃ', 'a j ɹ', CLOSED, { ...GLIDE, penalty: 0.2, except: ['en-gb'] }),
];

const LASTS: readonly (readonly [string, string, number])[] = [
  ['ក', 'k', 0], ['ត', 't', 0], ['ប', 'p', 0], ['ម', 'm', 0], ['ន', 'n', 0], ['ង', 'ŋ', 0], ['ល', 'l', 0], ['យ', 'j', 0], ['វ', 'w', 0],
  ['ដ', 'd', 0.1], ['ប', 'b', 0.1], ['ក', 'ɡ', 0.15], ['ច', 't͡ ʃ', 0.1], ['ច', 'd͡ ʒ', 0.2], ['ស', 's', 0.15], ['ហ្វ', 'f', 0.15], ['វ', 'v', 0.2],
  ['ស', 'z', 0.25], ['ស', 'ʃ', 0.25], ['ស', 'ʒ', 0.3], ['ត', 'θ', 0.25], ['ដ', 'ð', 0.3], ['ក', 'x', 0.25], ['ស', 't͡ s', 0.25], ['រ', 'r', 0.25], ['រ', 'ɾ', 0.25],
];
const lasts: Grapheme[] = LASTS.flatMap(([text, sounds, penalty]): Grapheme[] => {
  // Where a consonant could begin the next syllable as well, it does: "ប្រា".
  const rest: Limits = { leaves: CLOSED, strict: true, penalty, unusual: 1, ...(text === 'រ' ? { except: ['en-gb'] as const } : {}) };
  // "ុយ" and "ូវ" would be read as other vowels.
  return [
    { text, sounds, after: [NEEDS, OPEN], ...rest }, ...('យវរហ្វ'.includes(text) ? [{ text, sounds, after: [SHORT], ...rest }] : [{ text: `${text}់`, sounds, after: [SHORT], ...rest }]),
    ...(text.includes(UNDER) ? [] : [{ text: text + SILENT, sounds, after: [CLOSED], ...rest, penalty: 0.34 }]),
  ];
});

export const khmerStandard: ScriptPack = {
  lang: 'km',
  doubled: 'none',
  graphemes: [...onsets, ...vowels, ...lasts],
  distinct: true,
};
