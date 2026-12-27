import type { Grapheme, Position, ScriptPack } from '../script-pack.ts';

/** After и, a ј is written before а, е and у: "пијано", but "радио". */
const AFTER_I: Position = 'open';

/** Letters by their sounds, as nearly each has one of its own: "write as you speak, and read as it is written". */
const letters = (pairs: Readonly<Record<string, string>>): Grapheme[] =>
  Object.entries(pairs).map(([text, sounds]) => ({ text, sounds }));

/** What Serbian and Macedonian share. Each letter always sounds the same. */
export const SOUTH_SLAVIC: readonly Grapheme[] = [
  ...letters({
    п: 'p', б: 'b', т: 't', д: 'd', к: 'k', г: 'ɡ', ф: 'f', в: 'v', с: 's', з: 'z', х: 'x', ц: 't͡ s', м: 'm', н: 'n', л: 'l', р: 'r',
  }),
  { text: 'љ', sounds: 'l j', strict: true, penalty: 0.05 },
  { text: 'њ', sounds: 'n j', strict: true, penalty: 0.05 },
  // As in "банка" and "паркинг".
  { text: 'нк', sounds: 'ŋ k', penalty: 0.1 },
  { text: 'нг', sounds: 'ŋ ɡ', penalty: 0.1 },
  { text: 'нг', sounds: 'ŋ', penalty: 0.2 },

  // A w is в, as in "викенд", but у at the end of a diphthong, as in "шоу".
  { text: 'в', sounds: 'w', notAfter: ['vowel'], penalty: 0.1 },
  { text: 'у', sounds: 'w', after: ['vowel'] },
  { text: 'ев', sounds: 'ə w', notAfter: [AFTER_I], penalty: 0.19 },

  { text: 'а', sounds: 'a', notAfter: [AFTER_I] },
  { text: 'е', sounds: 'ɛ', notAfter: [AFTER_I] },
  { text: 'и', sounds: 'i', leaves: AFTER_I },
  { text: 'о', sounds: 'ɔ' },
  { text: 'у', sounds: 'u', notAfter: [AFTER_I] },
  { text: 'ја', sounds: 'a', after: [AFTER_I], penalty: 0.02 },
  { text: 'је', sounds: 'ɛ', after: [AFTER_I], penalty: 0.02 },
  { text: 'ју', sounds: 'u', after: [AFTER_I], penalty: 0.02 },
  { text: 'ја', sounds: 'j a' },
  { text: 'је', sounds: 'j ɛ' },
  { text: 'ји', sounds: 'j i', leaves: AFTER_I },
  { text: 'јо', sounds: 'j ɔ' },
  { text: 'ју', sounds: 'j u' },
  { text: 'ј', sounds: 'j', after: ['vowel'] },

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

export const cyrillicSerbian: ScriptPack = {
  lang: 'sr-Cyrl',
  graphemes: [
    ...SOUTH_SLAVIC,
    ...letters({ ш: 'ʂ', ж: 'ʐ', ч: 't͡ ʂ', џ: 'd͡ ʐ' }),
    // Softer than ч and џ. For the sounds of "tune" and "due" in British, тј and дј are more usual.
    { text: 'ћ', sounds: 't͡ ɕ' },
    { text: 'ђ', sounds: 'd͡ ʑ' },
    { text: 'ћ', sounds: 't j', strict: true, penalty: 0.15 },
    { text: 'ђ', sounds: 'd j', strict: true, penalty: 0.15 },
  ],
};
