import type { Grapheme, Position, ScriptPack } from '../script-pack.ts';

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
  { text: 'η', sounds: 'i', length: 'long' },
  { text: 'ο', sounds: 'o̞', length: 'short', leaves: OPEN },
  { text: 'ω', sounds: 'o̞', length: 'long' },
  { text: 'ου', sounds: 'u' },
  { text: 'ου', sounds: 'w' },
  // Greek has no ɜ; loanwords such as "σερφ" and "μπέργκερ" use ε.
  { text: 'ε', sounds: 'ɜ', leaves: OPEN, penalty: 0.2 },

  { text: 'ϊ', sounds: 'j', after: [OPEN] },
  { text: 'ι', sounds: 'j', after: [...CONSONANTS, 'vowel'], joins: true },
  // γ is only close to j before ε and ι.
  { text: 'γε', sounds: 'j e̞', leaves: OPEN, penalty: 0.05 },
  { text: 'γι', sounds: 'j i', length: 'short', penalty: 0.05 },
  { text: 'γη', sounds: 'j i', length: 'long', penalty: 0.05 },
  { text: 'γι', sounds: 'j', penalty: 0.05, joins: true },
];

export const greekModern: ScriptPack = {
  id: 'grek-el',
  lang: 'el-Grek',
  name: 'Greek (modern)',
  graphemes,
  finals: { σ: 'ς' },
  accented: true,
};
