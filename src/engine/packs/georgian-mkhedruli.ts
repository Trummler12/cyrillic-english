import { ALL_LETTERS, type Grapheme, type Position, type ScriptPack } from '../script-pack.ts';

/** After a უ, also one for a w, no second one follows: "ვუდი" for "wood". */
const AFTER_U: Position = '~u';

/** Letters by their sounds: each letter always sounds the same, and there are no capitals. */
const letters = (pairs: Readonly<Record<string, string>>): Grapheme[] =>
  Object.entries(pairs).map(([text, sounds]) => ({ text, sounds }));

const graphemes: Grapheme[] = [
  ...letters({
    ა: 'a', ბ: 'b', გ: 'ɡ', დ: 'd', ე: 'ɛ', ვ: 'v', ზ: 'z', ი: 'i', ლ: 'l', მ: 'm', ნ: 'n', ო: 'ɔ', ჟ: 'ʒ',
    რ: 'r', ს: 's', შ: 'ʃ', ჩ: 't͡ ʃ', ც: 't͡ s', ძ: 'd͡ z', ხ: 'x', ჯ: 'd͡ ʒ', ჰ: 'h',
  }),
  { text: 'უ', sounds: 'u', notAfter: [AFTER_U], leaves: AFTER_U },
  // Georgian tells p, t and k with a breath from those without. Loanwords take the latter: "კომპიუტერი", "პარკი".
  ...letters({ პ: 'p', ტ: 't', კ: 'k' }),
  // Georgian has no f, and writes the p with a breath for it: "ფილმი".
  { text: 'ფ', sounds: 'f', penalty: 0.05 },
  // Nor th, which is the t with a breath in names such as "ელიზაბეთ".
  { text: 'თ', sounds: 'θ', penalty: 0.25 },
  // As in "ბანკი" and "პარკინგი".
  { text: 'ნკ', sounds: 'ŋ k', penalty: 0.1 },
  { text: 'ნგ', sounds: 'ŋ ɡ', penalty: 0.1 },
  { text: 'ნგ', sounds: 'ŋ', penalty: 0.2 },

  // As in "უიკენდი" and "შოუ".
  { text: 'უ', sounds: 'w', notAfter: [AFTER_U], leaves: AFTER_U },
  // As in "ჰოლივუდი".
  { text: 'ვუ', sounds: 'w u', leaves: AFTER_U, penalty: 0.1 },
  // As in "ილმაზი" for "Yılmaz".
  ...['ɨ', 'ɯ'].map((sounds): Grapheme => ({ text: 'ი', sounds, penalty: 0.15 })),
  // No letter for j either: "იორკი", "მაიამი", "მუსიკა".
  { text: 'ი', sounds: 'j' },
  { text: 'ი', sounds: 'j i', penalty: 0.08 },

  // For ü and ö, as in "მიუნხენი" and "კიოლნი".
  { text: 'იუ', sounds: 'y', notAfter: ['vowel', AFTER_U], penalty: 0.2 },
  { text: 'იო', sounds: 'ø', notAfter: ['vowel', AFTER_U], penalty: 0.2 },
  { text: 'უ', sounds: 'y', after: ['vowel'], penalty: 0.3 },
  { text: 'ო', sounds: 'ø', after: ['vowel', AFTER_U], penalty: 0.3 },
  // Nor a schwa: ე as in "კომპიუტერი" and "სერფინგი", but ა at the end, as in "სოდა".
  { text: 'ე', sounds: 'ə', notAtEnd: true, penalty: 0.2 },
  { text: 'ა', sounds: 'ə', atEnd: true, penalty: 0.2 },
  { text: 'ე', sounds: 'ɜ', penalty: 0.2 },
  { text: 'ე', sounds: 'ɘ', except: ['en'], penalty: 0.1 },
];

export const georgianMkhedruli: ScriptPack = {
  lang: 'ka',
  follows: ALL_LETTERS,
  // As in "ბრაშოვი".
  additions: { ro: [{ text: 'ა', sounds: 'ə', penalty: 0.1 }] },
  doubled: 'none',
  graphemes,
};
