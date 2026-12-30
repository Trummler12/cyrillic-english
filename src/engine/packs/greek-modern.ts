import { ALL_LETTERS, type Grapheme, type Position, type ScriptPack } from '../script-pack.ts';

/** Letters that would melt with a following ι into another sound. */
const OPEN: Position = 'open';
const VOWELS: Position[] = [OPEN, 'vowel'];
const CONSONANTS: Position[] = ['consonant', 'n', 'm', 's'];

const graphemes: Grapheme[] = [
  { text: 'α', sounds: 'a', leaves: OPEN },
  { text: 'β', sounds: 'v' },
  { text: 'γκ', sounds: 'ɡ', notAfter: VOWELS },
  { text: 'δ', sounds: 'ð' },
  { text: 'ε', sounds: 'e̞', leaves: OPEN },
  { text: 'ζ', sounds: 'z' },
  { text: 'θ', sounds: 'θ' },
  { text: 'κ', sounds: 'k' },
  { text: 'λ', sounds: 'l' },
  { text: 'μ', sounds: 'm', notAfter: ['s'], leaves: 'm' },
  { text: 'ν', sounds: 'n', leaves: 'n' },
  { text: 'ξ', sounds: 'k s', leaves: 's' },
  { text: 'π', sounds: 'p', notAfter: ['m'] },
  { text: 'ρ', sounds: 'r' },
  { text: 'σ', sounds: 's', leaves: 's' },
  { text: 'τ', sounds: 't', notAfter: ['n'] },
  { text: 'φ', sounds: 'f' },
  { text: 'χ', sounds: 'x' },
  { text: 'ψ', sounds: 'p s', notAfter: ['m'], leaves: 's' },
  { text: 'τσ', sounds: 't͡ s', leaves: 's' },
  { text: 'τζ', sounds: 'd͡ z' },
  // Before μ, σ is read nearly like ζ, which is still the letter for a z.
  { text: 'σμ', sounds: 's m', leaves: 'm', penalty: 0.2 },

  // Greek has no sh; loanwords such as "σόου" use the letters of the sharp sounds, never θ or δ, which are nearly as close.
  { text: 'σ', sounds: 'ʃ', leaves: 's', penalty: 0.4 },
  { text: 'ζ', sounds: 'ʒ', penalty: 0.4 },
  // As in "τσεκ" and "τζιν"; otherwise d and ζ apart would win, as "ντζ".
  { text: 'τσ', sounds: 't͡ ʃ', leaves: 's', penalty: 0.4 },
  { text: 'τζ', sounds: 'd͡ ʒ', penalty: 0.4 },
  { text: 'ξ', sounds: 'k ʃ', leaves: 's', penalty: 0.4 },
  { text: 'νξ', sounds: 'ŋ k ʃ', leaves: 's', penalty: 0.41 },
  { text: 'ψ', sounds: 'p ʃ', notAfter: ['m'], leaves: 's', penalty: 0.4 },

  // Two letters for one sound, which readers know from loanwords. Between vowels, some hear a nasal in them.
  { text: 'μπ', sounds: 'b', notAfter: [...VOWELS, 'm'] },
  { text: 'μπ', sounds: 'b', after: VOWELS, penalty: 0.1 },
  { text: 'μπ', sounds: 'm b' },
  { text: 'ντ', sounds: 'd', notAfter: [...VOWELS, 'n'] },
  { text: 'ντ', sounds: 'd', after: VOWELS, penalty: 0.1 },
  { text: 'ντ', sounds: 'n d' },
  { text: 'γκ', sounds: 'ɡ', after: VOWELS, penalty: 0.1 },
  // As in "μπανκ" and "πάρκινγκ".
  { text: 'νκ', sounds: 'ŋ k', penalty: 0.1 },
  { text: 'νξ', sounds: 'ŋ k s', leaves: 's', penalty: 0.1 },
  { text: 'νγκ', sounds: 'ŋ ɡ', penalty: 0.1 },
  { text: 'νγκ', sounds: 'ŋ', penalty: 0.2 },

  // ι and η sound the same today, and so do ο and ω. In ancient Greek, η and ω were the long ones.
  { text: 'ι', sounds: 'i', length: 'short', notAfter: [OPEN] },
  { text: 'ϊ', sounds: 'i', length: 'short', after: [OPEN] },
  ...['ɨ', 'ɯ'].map((sounds): Grapheme => ({ text: 'ι', sounds, notAfter: [OPEN], penalty: 0.1 })),
  { text: 'η', sounds: 'i', length: 'long' },
  { text: 'ο', sounds: 'o̞', length: 'short', leaves: OPEN },
  { text: 'ω', sounds: 'o̞', length: 'long' },
  { text: 'ου', sounds: 'u' },
  { text: 'ου', sounds: 'w' },
  // Greek has no æ; loanwords and names such as "Μπάτμαν" and "σάντουιτς" use α, although ε is closer.
  { text: 'α', sounds: 'æ', leaves: OPEN, penalty: 0.15 },
  // Nor has it ɜ; loanwords such as "σερφ" and "μπέργκερ" use ε.
  { text: 'ε', sounds: 'ɜ', leaves: OPEN, penalty: 0.2 },
  // Nor ö, as in "Γκέτε" for "Goethe".
  { text: 'ε', sounds: 'ø', leaves: OPEN, penalty: 0.2 },

  // υ was an ü in ancient Greek and still stands for a foreign one, as in "Μύλλερ".
  { text: 'υ', sounds: 'y', notAfter: [OPEN], penalty: 0.15 },

  { text: 'ϊ', sounds: 'j', after: [OPEN] },
  { text: 'ι', sounds: 'j', after: [...CONSONANTS, 'vowel'], joins: true },
  // γ is only close to j before ε and ι. After a consonant, ι is j by itself, as in "μιούζικ".
  { text: 'γε', sounds: 'j e̞', notAfter: CONSONANTS, leaves: OPEN, penalty: 0.05 },
  { text: 'γι', sounds: 'j i', length: 'short', penalty: 0.05 },
  { text: 'γη', sounds: 'j i', length: 'long', penalty: 0.05 },
  { text: 'γι', sounds: 'j', notAfter: CONSONANTS, penalty: 0.05, joins: true },
];

export const greekModern: ScriptPack = {
  lang: 'el-Grek',
  lengthens: true,
  follows: ALL_LETTERS.filter((letter) => !letter.startsWith('u')),
  doubled: 'none',
  graphemes,
  finals: { σ: 'ς' },
  accented: true,
};
