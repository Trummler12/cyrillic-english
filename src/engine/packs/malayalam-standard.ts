import type { Grapheme, Position, ScriptPack } from '../script-pack.ts';

// Spelled as Malayalam spells English words: "കമ്പ്യൂട്ടർ", "ബാങ്ക്", "ഇന്റർനെറ്റ്". Unlike its neighbours, it has letters
// of their own for n, r and l without a vowel, and writes p, t, k and "ch" double after a vowel.

/** After a vowel: any, the one that a consonant has by itself, and o or u, which want other letters after them. */
const VOWEL: Position = '~vowel';
const OWN: Position = '~own';
const BACK: Position = '~back';
/** After a short i without stress, where a last k is single: "മ്യൂസിക്", but "ക്ലിക്ക്". */
const WEAK_I: Position = '~weak-i';
const VOWELS = [VOWEL, OWN, BACK, WEAK_I];
/** After a long i, or a short one that only stands before another vowel. */
const LONG_I: Position = '~long-i';
const SHORT_I: Position = '~short-i';
const CLOSE = [...VOWELS, LONG_I];
/** After ർ, ൽ and ൾ, after ം, and after ൻ and ൺ. The last one follows a vowel where "nd" is ണ്ട. */
const LIQUID: Position = '~liquid';
const HUM: Position = '~hum';
const NASAL: Position = '~nasal';
const NASAL_OWN: Position = '~nasal-own';
const ENDED = [LIQUID, HUM, NASAL, NASAL_OWN];
/** A consonant that waits for its vowel or another consonant; the same after a ക or a hiss, which change a t. */
const BARE: Position = '~bare';
const BARE_S: Position = '~bare-s';
/** After a double letter, from which the next consonant stands apart: "നെറ്റ്‌വർക്ക്". */
const DOUBLE: Position = '~double';
/** After a ക, പ or ട that is single, since another consonant follows: "ടെക്സസ്", "മൈക്രോസോഫ്റ്റ്". */
const SINGLE: Position = '~single';
const SINGLE_P: Position = '~single-p';
const SINGLE_T: Position = '~single-t';
/** After m, n, l and r, where only a vowel or a യ can follow, and after യ and വ. */
const SONANT: Position = '~sonant';
const GLIDE: Position = '~glide';
const OPEN = [BARE, BARE_S, DOUBLE, SONANT, GLIDE];
const JOINS = [BARE, BARE_S, SINGLE, SINGLE_P];

const MARK = '്';
/** Keeps two letters side by side instead of joining them. */
const APART = `${MARK}\u200c`;

/** Inside a word, and with the mark for no vowel at its end. */
const both = (one: Grapheme): Grapheme[] => [{ ...one, notAtEnd: true }, { ...one, text: one.text + MARK, atEnd: true }];

const letter = (text: string, sounds: string, penalty = 0): Grapheme[] => {
  const leaves = 'സഫഷ'.includes(text) ? BARE_S : BARE;
  const apart = text === 'ബ' ? [DOUBLE, BARE_S] : 'വഹ'.includes(text) ? [DOUBLE] : [];
  const joins = [...JOINS, DOUBLE].filter((one) => !apart.includes(one));
  const after = ['start' as Position, ...CLOSE, ...ENDED].filter((one) => !(text === 'ബ' && one === HUM) && !(text === 'ഡ' && one === NASAL_OWN));
  return [
    { text, sounds, after, leaves, penalty }, { text: MARK + text, sounds, after: joins, leaves, penalty },
    ...(apart.length ? [{ text: APART + text, sounds, after: apart, leaves, penalty }] : []),
  ].flatMap(both);
};

/** At the end of a word, the ത for th is double too: "സ്മിത്ത്". */
const doubleAtEnd = (one: Grapheme): Grapheme[] => {
  if (!one.atEnd || one.text !== `ത${MARK}`) return [one];
  const twice: Position[] = [...CLOSE, LIQUID];
  return [{ ...one, after: one.after!.filter((position) => !twice.includes(position)) }, { ...one, text: `ത${MARK}ത${MARK}`, after: twice }];
};

/** p, k, "ch" and t. */
const doubled = (text: string, sounds: string, single: Position): Grapheme[] => {
  const isT = text === 'ട';
  const twice = `${text}${MARK}${text}`;
  return [
    ...both({ text, sounds, after: ['start'], leaves: BARE }),
    // After o and u a double ട, after other vowels a double റ, which is read the same: "റോബോട്ട്", "ക്രിക്കറ്റ്".
    ...(isT ? [...both({ text: twice, sounds, after: [BACK, LIQUID], leaves: DOUBLE }), ...both({ text: 'റ്റ', sounds, after: [VOWEL, OWN, LONG_I, WEAK_I], leaves: DOUBLE })]
      : both({ text: twice, sounds, after: [...CLOSE, LIQUID], leaves: DOUBLE }).flatMap((one): Grapheme[] => (
        // "ലിവർപൂൾ", but "ഹെൽപ്പ്" and "പാർക്കിങ്".
        text === 'പ' && one.notAtEnd ? [{ ...one, after: CLOSE }, { ...one, text, after: [LIQUID], leaves: BARE }]
          : text === 'ക' && one.atEnd ? [{ ...one, after: [...CLOSE, LIQUID].filter((position) => position !== WEAK_I) }, { ...one, text: text + MARK, after: [WEAK_I] }] : [one]))),
    { text, sounds, after: [...CLOSE, LIQUID, ...(isT ? [NASAL, NASAL_OWN] : [])], leaves: single, notAtEnd: true },
    ...both({ text, sounds, after: isT ? [HUM] : text === 'പ' ? [NASAL, NASAL_OWN] : [HUM, NASAL, NASAL_OWN], leaves: BARE }),
    // "സ്റ്റാലിൻ", but "ഓസ്ട്രേലിയ" and "ഡോക്ടർ".
    ...(isT ? [...both({ text: '്റ്റ', sounds, after: [BARE_S, SINGLE_P], leaves: DOUBLE }), { text: '്ട', sounds, after: [BARE_S, SINGLE_P], leaves: SINGLE_T, notAtEnd: true }, ...both({ text: '്ട', sounds, after: [BARE, SINGLE], leaves: BARE })]
      : both({ text: MARK + text, sounds, after: JOINS, leaves: BARE })),
    ...both({ text: APART + text, sounds, after: [DOUBLE], leaves: BARE }),
  ];
};

/** m, n, l and r before a vowel, joined to the consonant before, and without a vowel. */
const sonant = (text: string, sounds: string, joined = text): Grapheme[] => [
  // As in "ട്യൂണർ".
  { text, sounds, after: (['start', ...CLOSE, ...ENDED] as Position[]).filter((one) => text !== 'ന' || one !== BACK), leaves: SONANT, notAtEnd: true },
  ...(text === 'ന' ? [{ text: 'ണ', sounds, after: [BACK], leaves: SONANT, notAtEnd: true }] : []),
  { text: MARK + joined, sounds, after: joined === 'ര' ? [...JOINS, SINGLE_T] : JOINS, leaves: SONANT, notAtEnd: true },
  { text: MARK + joined + MARK, sounds, after: [...JOINS, SINGLE_T, DOUBLE], leaves: BARE, atEnd: true },
  { text: (joined === 'ല' ? APART : MARK) + text, sounds, after: [DOUBLE], leaves: SONANT, notAtEnd: true, ...(joined === 'ര' ? { penalty: 0.05 } : {}) },
];

/** Two sounds that have a way of their own to be written together. */
const pair = (text: string, sounds: string, after: Position[] = CLOSE, leaves = BARE): Grapheme[] => both({ text, sounds, after, leaves });

type Limits = Omit<Grapheme, 'text' | 'sounds' | 'after'>;
const FULL = { full: true };
/** A letter at the start, a sign after a consonant, and after another vowel a യ or വ that carries the sign: "പിയാനോ". */
const vowel = (alone: string, sign: string, sounds: string, limits: Limits = {}): Grapheme[] => {
  const front = /^[iɪeɛɘ]/.test(sounds);
  const one = { sounds, leaves: VOWEL, ...limits };
  return [
    { ...one, text: alone, after: ['start'] }, { ...one, text: sign, after: OPEN },
    { ...one, text: `യ${sign}`, after: [VOWEL, OWN, WEAK_I, SHORT_I, ...(front ? [BACK] : [])] }, ...(front ? [] : [{ ...one, text: `വ${sign}`, after: [BACK] }]),
  ];
};

const graphemes: Grapheme[] = [
  ...Object.entries({ ബ: 'b', ഡ: 'd', ഗ: 'ɡ', ഫ: 'f', സ: 's', ഷ: 'ʃ', ഖ: 'x', ഹ: 'h', ജ: 'd͡ ʒ', വ: 'v' }).flatMap(([text, sounds]) => letter(text, sounds)),
  ...letter('വ', 'w').filter(({ atEnd }) => !atEnd).map((one) => ({ ...one, leaves: GLIDE })),
  // There is no z or zh: "മ്യൂസിക്", "ടെലിവിഷൻ".
  ...letter('സ', 'z', 0.2), ...letter('ഷ', 'ʒ', 0.2), ...letter('ത', 'θ', 0.2).flatMap(doubleAtEnd), ...letter('ദ', 'ð', 0.2),
  ...doubled('പ', 'p', SINGLE_P), ...doubled('ക', 'k', SINGLE), ...doubled('ച', 't͡ ʃ', SINGLE), ...doubled('ട', 't', SINGLE_T),
  // As in "പിത്സ".
  ...pair('ത്സ', 't͡ s', ['start', ...CLOSE, ...ENDED], BARE_S),

  ...sonant('മ', 'm'), ...sonant('ന', 'n'), ...sonant('ല', 'l'), ...sonant('റ', 'r', 'ര'),
  { text: 'ം', sounds: 'm', after: [...CLOSE, LIQUID], leaves: HUM },
  { text: 'ൻ', sounds: 'n', after: [VOWEL, LONG_I, WEAK_I], leaves: NASAL }, { text: 'ൻ', sounds: 'n', after: [OWN], leaves: NASAL_OWN }, { text: 'ൺ', sounds: 'n', after: [BACK], leaves: NASAL_OWN }, { text: 'ൺ', sounds: 'n', after: [LIQUID], leaves: NASAL },
  { text: 'ൽ', sounds: 'l', after: [VOWEL, OWN, LONG_I, WEAK_I], leaves: LIQUID }, { text: 'ൾ', sounds: 'l', after: [BACK], leaves: LIQUID },
  { text: 'ർ', sounds: 'r', after: CLOSE, leaves: LIQUID },
  // As in "വേൾഡ്" and "ഗേൾ", where the r is not written.
  { text: 'ൾ', sounds: 'ɹ l', after: CLOSE, leaves: LIQUID, penalty: 0.2 }, { text: 'േൾ', sounds: 'ɜ ɹ l', ...FULL, after: OPEN, leaves: LIQUID, penalty: 0.1 },
  // A vowel through the nose ends in an n.
  { text: 'ൻ', sounds: 'ɴ', after: [VOWEL, OWN, LONG_I, WEAK_I], leaves: NASAL }, { text: 'ൺ', sounds: 'ɴ', after: [BACK], leaves: NASAL },

  // "കമ്പ്യൂട്ടർ", "സെപ്റ്റംബർ", "ഇന്റർനെറ്റ്", "ലണ്ടൻ", "മാഞ്ചസ്റ്റർ", "ബാങ്ക്", "സിംഗപ്പൂർ", "ബോയിങ്".
  ...pair('മ്പ', 'm p'), ...pair('ംബ', 'm b'), ...pair('ന്റ', 'n t', CLOSE, DOUBLE), ...pair('ണ്ട', 'n d', [OWN, BACK]), ...pair('ഞ്ച', 'n t͡ ʃ'),
  ...pair('ങ്ക', 'ŋ k'), ...pair('ംഗ', 'ŋ ɡ'), ...pair('ങ', 'ŋ', CLOSE, SINGLE), { text: 'ംഗ', sounds: 'ŋ', after: CLOSE, leaves: BARE, notAtEnd: true, penalty: 0.1 },

  // Each consonant is read with this vowel by itself.
  ...['ə', 'ʌ'].flatMap((sounds) => vowel('അ', '', sounds, { ...FULL, leaves: OWN })),
  ...vowel('അ', '', 'a', { ...FULL, atEnd: true, penalty: 0.02 }), ...vowel('ആ', 'ാ', 'a', { ...FULL, notAtEnd: true }), ...vowel('ആ', 'ാ', 'æ', { ...FULL, penalty: 0.05 }),
  ...vowel('ഇ', 'ി', 'ɪ', { ...FULL, unstressed: true, leaves: WEAK_I }), ...vowel('ഇ', 'ി', 'ɪ', { ...FULL, penalty: 0.01 }), ...vowel('ഈ', 'ീ', 'i', { ...FULL, notAtEnd: true, leaves: LONG_I }).filter(({ text }) => text), ...vowel('ഇ', 'ി', 'i', { ...FULL, atEnd: true }), ...vowel('ഇ', 'ി', 'i', { ...FULL, notAtEnd: true, leaves: SHORT_I }),
  ...vowel('ഉ', 'ു', 'ʊ', { ...FULL, leaves: BACK }), ...vowel('ഊ', 'ൂ', 'u', { ...FULL, leaves: BACK }),
  // The long letter is for the e of languages that have an ɛ besides. An only e is as short as it sounds: "പെഡ്രോ".
  ...['ɛ', 'E'].flatMap((sounds) => vowel('എ', 'െ', sounds, { ...FULL, length: 'short' })), ...vowel('ഏ', 'േ', 'ɛ', { ...FULL, length: 'long' }), ...vowel('ഏ', 'േ', 'e', FULL), ...vowel('ഏ', 'േ', 'e j', { only: ['en'] }),
  ...vowel('ഓ', 'ോ', 'o', { ...FULL, leaves: BACK }), ...vowel('ഓ', 'ോ', 'o w', { only: ['en', 'pt'], leaves: BACK }), ...vowel('ഓ', 'ോ', 'ɔ', { ...FULL, leaves: BACK, penalty: 0.05 }),

  // "ടൈം" and "ഹൗസ്", but "ഫയർ" and "പവർ" before another vowel; "ബോയ്" and "പോയിന്റ്".
  ...vowel('ഐ', 'ൈ', 'a j', { leaves: LONG_I }), ...vowel('അയ', 'യ', 'a j', { leaves: GLIDE, notAtEnd: true }),
  ...vowel('ഔ', 'ൗ', 'a w', { leaves: BACK }), ...vowel('അവ', 'വ', 'a w', { leaves: GLIDE, notAtEnd: true }),
  ...vowel('ഓയ്', 'ോയ്', 'ɔ j', { atEnd: true, penalty: 0.05 }), ...vowel('ഓയി', 'ോയി', 'ɔ j', { notAtEnd: true, penalty: 0.05 }),
  { text: 'യ', sounds: 'j', after: ['start', ...CLOSE], leaves: GLIDE, notAtEnd: true }, { text: 'യ', sounds: 'j', after: ENDED, leaves: GLIDE, notAtEnd: true, penalty: 0.02 }, { text: '്യ', sounds: 'j', after: [...JOINS, SONANT, SINGLE_T], leaves: GLIDE, notAtEnd: true },
  { text: 'യ്', sounds: 'j', after: VOWELS, leaves: LIQUID, penalty: 0.02 },
  { text: 'വ്', sounds: 'w', after: CLOSE, leaves: LIQUID, penalty: 0.05 },

  // For ü and ö, as in "മ്യൂണിക്ക്".
  ...['y', 'j y'].flatMap((sounds): Grapheme[] => [
    { text: 'യൂ', sounds, ...FULL, after: ['start', ...CLOSE, ...ENDED], leaves: BACK, penalty: 0.1 }, { text: '്യൂ', sounds, ...FULL, after: [...JOINS, SONANT, SINGLE_T], leaves: BACK, penalty: 0.1 },
  ]),
  ...vowel('ഓ', 'ോ', 'ø', { ...FULL, leaves: BACK, penalty: 0.25 }), ...vowel('എ', 'െ', 'ɘ', { ...FULL, except: ['en'], penalty: 0.1 }),
];

export const malayalamStandard: ScriptPack = {
  lang: 'ml',
  follows: ['i', 'ir', 'i$'],
  doubled: 'none',
  graphemes,
  distinct: true,
};
