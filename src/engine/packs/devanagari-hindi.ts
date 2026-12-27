import type { Grapheme, ScriptPack } from '../script-pack.ts';
import { AFTER_I, BARE, consonant, VOWEL, vowel } from './abugida.ts';

// Spelled as Hindi spells English words: t and d are the ones made further back (ट and ड), and a dot
// below tells sounds from abroad, such as फ़ for f and ज़ for z.

const letter = consonant('्');

/** A nasal before a consonant made in the same place is a dot above the vowel, as in "इंडिया" and "पंप". */
const nasal = (text: string, sounds: string, penalty = 0): Grapheme => ({ text: `ं${text}`, sounds, after: [VOWEL, AFTER_I], leaves: BARE, penalty });

const graphemes: Grapheme[] = [
  ...Object.entries({
    प: 'p', ब: 'b', ट: 't', ड: 'd', क: 'k', ग: 'ɡ', फ़: 'f', स: 's', ज़: 'z', श: 'ʃ', ख़: 'x', ह: 'h',
    च: 't͡ ʃ', ज: 'd͡ ʒ', म: 'm', न: 'n', ल: 'l', र: 'r', व: 'v',
  }).flatMap(([text, sounds]) => letter(text, sounds)),
  // One letter stands for v and w, which is read as either: "वीकेंड".
  ...letter('व', 'w', { notAtEnd: true }),
  ...letter('य', 'j', { notAtEnd: true, only: ['en'] }),
  ...letter('य', 'j', { notAtEnd: true, except: ['en'] }).map((grapheme) => (grapheme.after?.includes(BARE) ? { ...grapheme, penalty: 0.1 } : grapheme)),
  // The t with a breath and the d of the teeth: "थैंक" and "मदर".
  ...letter('थ', 'θ', { penalty: 0.2 }),
  ...letter('द', 'ð', { penalty: 0.2 }),
  // As in "टेलीविज़न".
  ...letter('ज़', 'ʒ', { penalty: 0.2 }),

  ...Object.entries({ ट: 't', ड: 'd', च: 't͡ ʃ', ज: 'd͡ ʒ', स: 's' }).map(([text, sounds]) => nasal(text, `n ${sounds}`)),
  ...Object.entries({ प: 'p', ब: 'b' }).map(([text, sounds]) => nasal(text, `m ${sounds}`)),
  nasal('क', 'ŋ k'),
  nasal('ग', 'ŋ ɡ'),
  nasal('ग', 'ŋ', 0.2),

  // Each consonant is read with this vowel by itself, but not at the end of a word.
  ...vowel('अ', '', 'ə', { full: true, notAtEnd: true }),
  { text: 'अ', sounds: 'ə', after: ['start'], atEnd: true, leaves: VOWEL },
  ...vowel('आ', 'ा', 'ə', { full: true, atEnd: true, notAfter: [AFTER_I], penalty: 0.2 }),
  ...vowel('आ', 'ा', 'a', { full: true, notAfter: [AFTER_I] }),
  ...vowel('इ', 'ि', 'ɪ', { full: true, notAtEnd: true, leaves: AFTER_I }),
  ...vowel('ई', 'ी', 'i', { full: true, leaves: AFTER_I }),
  ...vowel('उ', 'ु', 'ʊ', { full: true, notAtEnd: true }),
  ...vowel('ऊ', 'ू', 'u', { full: true }),
  ...vowel('ए', 'े', 'ɛ', { full: true }),
  ...vowel('ए', 'े', 'e j'),
  ...vowel('ऐ', 'ै', 'æ', { full: true }),
  ...vowel('ओ', 'ो', 'o', { full: true, notAfter: [AFTER_I] }),
  ...vowel('ओ', 'ो', 'o w', { notAfter: [AFTER_I] }),
  // Made for English words, as in "ऑफ़िस" and "कॉफ़ी".
  ...vowel('ऑ', 'ॉ', 'ɔ', { full: true }),

  // A य leads from an i to the next vowel, as in "इंडिया" and "रेडियो".
  ...vowel('इया', 'िया', 'i ə', { full: true, atEnd: true, penalty: 0.2 }),
  ...vowel('इया', 'िया', 'ɪ ə', { full: true, atEnd: true, penalty: 0.2 }),
  ...vowel('इया', 'िया', 'i a', { full: true }),
  ...vowel('इयो', 'ियो', 'i o', { full: true }),
  ...vowel('इयो', 'ियो', 'i o w'),

  // Languages other than English have an i there, as in "मिलियन".
  ...([['ियो', 'j o'], ['िया', 'j a']] as const).map(([text, sounds]): Grapheme => (
    { text, sounds, after: [BARE], leaves: VOWEL, except: ['en'], strict: true, full: true, penalty: 0.03 })),

  ...vowel('ऑय', 'ॉय', 'ɔ j', { atEnd: true }),
  // The end of a diphthong, as in "टाइम" and "हाउस".
  { text: 'इ', sounds: 'j', after: [VOWEL, AFTER_I], leaves: VOWEL },
  { text: 'उ', sounds: 'w', after: [VOWEL, AFTER_I], leaves: VOWEL },

  // For ü and ö, as in "म्यूनिख" and "गेटे".
  ...letter('यू', 'y', { penalty: 0.1 }).map((grapheme) => ({ ...grapheme, leaves: VOWEL })),
  ...vowel('ए', 'े', 'ø', { full: true, penalty: 0.25 }),
  ...vowel('ए', 'े', 'ɘ', { full: true, except: ['en'], penalty: 0.1 }),
];

export const devanagariHindi: ScriptPack = {
  lang: 'hi',
  graphemes,
  distinct: true,
};
