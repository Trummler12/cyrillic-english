import { ALL_LETTERS, ENGLISH_TH, type Grapheme, MALAY_W, POLISH_L, type Position, type ScriptPack, SPANISH_Z, UKRAINIAN } from '../script-pack.ts';

/** After и, Serbian writes a ј before а, е and у, and Macedonian only before а: "пијано", but "радио". */
const AFTER_I: Position = 'open';
/** After the у of a diphthong, another w is a в: "ноувер" for "nowhere". */
const AFTER_W: Position = 'hard';
const CONSONANT: Position[] = ['consonant'];
const NOT_CONSONANT: Position[] = ['start', 'vowel', AFTER_I, AFTER_W];

/** Letters by their sounds, as nearly each has one of its own: "write as you speak, and read as it is written". */
const letters = (pairs: Readonly<Record<string, string>>): Grapheme[] =>
  Object.entries(pairs).map(([text, sounds]) => ({ text, sounds }));

/** What Serbian and Macedonian share, given how they write е and у after и. Each letter always sounds the same. */
export const southSlavic = (ie: string, iu: string): readonly Grapheme[] => [
  ...letters({
    п: 'p', б: 'b', т: 't', д: 'd', к: 'k', г: 'ɡ', ф: 'f', в: 'v', с: 's', з: 'z', х: 'x', ц: 't͡ s', м: 'm', н: 'n', л: 'l', р: 'r',
  }),
  ...ENGLISH_TH,
  { text: 'љ', sounds: 'l j', strict: true, penalty: 0.05 },
  { text: 'њ', sounds: 'n j', strict: true, penalty: 0.05 },
  // The same before no vowel, as in "Коњ". Other consonants are never soft.
  ...letters({ љ: 'ʎ', њ: 'ɲ' }),
  // And before any vowel, as in "Ел Нињо".
  ...['ʝ', 'ʲ'].flatMap((soft) => letters({ љ: `l ${soft}`, њ: `n ${soft}` }).map((one): Grapheme => ({ ...one, leaves: 'consonant' }))),
  { text: 'е', sounds: 'ʲ ɛ', after: CONSONANT, strict: true },
  // As in "банка" and "паркинг".
  { text: 'нк', sounds: 'ŋ k', penalty: 0.1 },
  { text: 'нг', sounds: 'ŋ ɡ', penalty: 0.1 },
  { text: 'нг', sounds: 'ŋ', penalty: 0.2 },

  // A w is в, as in "викенд", but у at the end of a diphthong, as in "шоу".
  { text: 'в', sounds: 'w', notAfter: ['vowel'], penalty: 0.1 },
  { text: 'у', sounds: 'w', after: ['vowel'], leaves: AFTER_W, except: ['id'] },
  { text: 'ев', sounds: 'ə w', notAfter: [AFTER_I], penalty: 0.19 },

  { text: 'а', sounds: 'a', notAfter: [AFTER_I] },
  { text: 'е', sounds: 'ɛ', notAfter: [AFTER_I] },
  { text: 'и', sounds: 'i', leaves: AFTER_I, full: true },
  // As in "Јилмаз" and "Крим".
  ...['ɨ', 'ɯ'].map((sounds): Grapheme => ({ text: 'и', sounds, leaves: AFTER_I, full: true, penalty: 0.1 })),
  { text: 'о', sounds: 'ɔ' },
  { text: 'у', sounds: 'u', notAfter: [AFTER_I] },
  { text: 'ја', sounds: 'a', after: [AFTER_I], penalty: 0.02 },
  { text: ie, sounds: 'ɛ', after: [AFTER_I], penalty: 0.02 },
  { text: iu, sounds: 'u', after: [AFTER_I], penalty: 0.02 },
  ...([['ја', 'j a'], ['је', 'j ɛ'], ['јо', 'j ɔ']] as const).flatMap(([text, sounds]): Grapheme[] => [
    { text, sounds, after: NOT_CONSONANT }, { text, sounds, after: CONSONANT, only: ['en', 'hr', 'mk', 'sr'] },
  ]),
  // Languages other than English and Croatian itself, as in "дјеца", have an i there: "милион", "идиот".
  ...([['ија', 'j a'], [`и${ie}`, 'j ɛ'], ['ио', 'j ɔ']] as const).map(([text, sounds]): Grapheme => (
    { text, sounds, after: CONSONANT, except: ['en', 'hr', 'mk', 'sr'], strict: true, penalty: 0.03 })),
  // As in "yourself".
  { text: 'је', sounds: 'j ɜ', strict: true, penalty: 0.2 },
  // As in "Јирген", and at the end "Надја".
  { text: 'ји', sounds: 'j y', leaves: AFTER_I, strict: true, penalty: 0.2 },
  { text: 'ја', sounds: 'j ə', atEnd: true, strict: true, penalty: 0.27 },
  { text: 'ји', sounds: 'j i', leaves: AFTER_I },
  { text: 'ји', sounds: 'j ɯ', leaves: AFTER_I, penalty: 0.1 },
  { text: 'ју', sounds: 'j u' },
  { text: 'ј', sounds: 'j', after: ['vowel', AFTER_I] },

  // For ü and ö, as in "Минхен" and "Келн".
  { text: 'и', sounds: 'y', leaves: AFTER_I, penalty: 0.2 },
  { text: 'е', sounds: 'ø', notAfter: [AFTER_I], penalty: 0.2 },
  // Nor a schwa: е as in "компјутер" and "серфинг", but а at the end, as in "сода".
  { text: 'е', sounds: 'ə', notAfter: [AFTER_I], notAtEnd: true, penalty: 0.2 },
  { text: 'а', sounds: 'ə', notAfter: [AFTER_I], atEnd: true, penalty: 0.2 },
  { text: 'ја', sounds: 'ə', after: [AFTER_I], penalty: 0.2 },
  { text: 'е', sounds: 'ɜ', notAfter: [AFTER_I], penalty: 0.2 },
  { text: 'е', sounds: 'ɘ', notAfter: [AFTER_I], except: ['en'], penalty: 0.1 },
];

/** Letters that stay as they are before an и as well: "куќи". */
export const beforeI = (pairs: Readonly<Record<string, string>>): Grapheme[] =>
  Object.entries(pairs).map(([text, sound]) => ({ text: `${text}и`, sounds: `${sound} i`, leaves: AFTER_I, full: true }));

/** Croatian is spelled letter by letter: "књига", and "иако" without a ј, as the Latin letters would have one too. */
export const CROATIAN: readonly Grapheme[] = [
  ...beforeI({ њ: 'ɲ', љ: 'ʎ' }),
  { text: 'а', sounds: 'a', after: [AFTER_I] },
  { text: 'е', sounds: 'ɛ', after: [AFTER_I] },
  { text: 'у', sounds: 'u', after: [AFTER_I] },
];

/** Bulgarian names with "ъ" have an а, as in "Сарнев". */
export const BULGARIAN_A: Grapheme[] = [{ text: 'а', sounds: 'ɤ', penalty: 0.1 }];

export const cyrillicSerbian: ScriptPack = {
  lang: 'sr-Cyrl',
  follows: ALL_LETTERS,
  additions: { ...SPANISH_Z, bg: BULGARIAN_A, pl: POLISH_L, hr: CROATIAN, sr: CROATIAN, mk: [...CROATIAN, ...beforeI({ ћ: 'c', ђ: 'ɟ' })], id: MALAY_W, ro: [{ text: 'а', sounds: 'ə', penalty: 0.1 }], uk: UKRAINIAN },
  doubled: 'none',
  graphemes: [
    ...southSlavic('је', 'ју'),
    ...letters({ ш: 'ʂ', ж: 'ʐ', ч: 't͡ ʂ', џ: 'd͡ ʐ' }),
    // Softer than ч and џ. For the sounds of "tune" and "due" in British, тј and дј are more usual.
    { text: 'ћ', sounds: 't͡ ɕ' },
    { text: 'ђ', sounds: 'd͡ ʑ' },
    { text: 'ћ', sounds: 'c' },
    { text: 'ћ', sounds: 't ʝ', leaves: 'consonant' },
    { text: 'ђ', sounds: 'd ʝ', leaves: 'consonant' },
    { text: 'ђ', sounds: 'ɟ' },
    { text: 'ћ', sounds: 't j', strict: true, penalty: 0.15 },
    { text: 'ђ', sounds: 'd j', strict: true, penalty: 0.15 },
  ],
};
