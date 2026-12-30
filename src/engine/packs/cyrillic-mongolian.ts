import { ALL_LETTERS, ENGLISH_TH, type Grapheme, type Position, type ScriptPack } from '../script-pack.ts';

// Mongolian writes long vowels twice, as in "Улаанбаатар", and tells the u of "good" (у) from the one of "food" (үү).
// Like the pack for Kazakh, this one goes by the sounds of the letters, not by loanwords taken over from Russian.

/** After a vowel written twice, where the same one is not written a third time. */
const after = (text: string): Position => `~after-${text}`;
/** After й, where an э would only spell out what е says by itself. */
const AFTER_J: Position = '~after-j';
/** After a single э or и, which form no diphthong with у, so that a w there is a в: "эвэй" for "away". */
const AFTER_FRONT: Position = '~after-front';
const AFTER_VOWEL: Position[] = ['vowel', AFTER_J, AFTER_FRONT, ...[...'аоэиүө'].map(after)];
const APART: Position[] = ['start', ...AFTER_VOWEL];
const CONSONANT: Position[] = ['consonant'];

/** A vowel, written twice where it is long. */
const vowel = (text: string, sounds: string, limits: Partial<Grapheme> = {}): Grapheme[] => [
  { text, sounds, length: 'short', ...limits }, { text: text + text, sounds, length: 'long', leaves: after(text), ...limits },
];
/** As in "сиинг" for "seeing". */
const same = (text: string, sounds: string): Grapheme => ({ text: '', sounds, after: [after(text)], leaves: 'vowel', full: true, penalty: 0.05 });

const graphemes: Grapheme[] = [
  // Soft consonants before no vowel, as in the Spanish "Севилья" or the Hungarian "Надь".
  ...Object.entries({ нь: 'ɲ', ль: 'ʎ', ть: 'c', дь: 'ɟ' }).map(([text, sounds]): Grapheme => ({ text, sounds })),
  // After a soft consonant, е begins with no j of its own.
  ...['ʲ ɛ', 'ʲ e'].map((sounds): Grapheme => ({ text: 'е', sounds, after: CONSONANT })),
  ...['ʝ ɔ', 'ʝ o'].map((sounds): Grapheme => ({ text: 'ьо', sounds, after: CONSONANT })),
  ...['ʲ ɔ', 'ʲ o'].map((sounds): Grapheme => ({ text: 'ё', sounds, after: CONSONANT })),
  ...Object.entries({
    п: 'p', б: 'b', т: 't', д: 'd', к: 'k', г: 'ɡ', ф: 'f', с: 's', ш: 'ʃ', х: 'x', ц: 't͡ s', ч: 't͡ ʃ', м: 'm', н: 'n', л: 'l', р: 'r',
  }).map(([text, sounds]): Grapheme => ({ text, sounds })),
  { text: 'х', sounds: 'h', penalty: 0.05 },
  // One letter for v and w: "Вашингтон".
  { text: 'в', sounds: 'v' }, { text: 'в', sounds: 'w', after: ['start', ...CONSONANT] }, { text: 'в', sounds: 'w', after: AFTER_VOWEL, penalty: 0.05 },
  // Read as in "jazz" and "beds". They are the closest to the sounds of "vision" and "zoo" too.
  { text: 'ж', sounds: 'd͡ ʒ' }, { text: 'ж', sounds: 'ʒ', penalty: 0.12 },
  { text: 'з', sounds: 'd͡ z' }, { text: 'з', sounds: 'z', penalty: 0.12 },
  // There is no th.
  ...ENGLISH_TH,
  // An н before к and г is read as ng: "банк", "паркинг".
  { text: 'нк', sounds: 'ŋ k' }, { text: 'нг', sounds: 'ŋ ɡ' }, { text: 'нг', sounds: 'ŋ', penalty: 0.15 },

  ...vowel('а', 'a'), ...vowel('о', 'ɔ'), ...vowel('э', 'ɛ'), ...vowel('э', 'e'), ...vowel('и', 'i'), ...vowel('ү', 'u'),
  { text: 'у', sounds: 'ʊ' }, { text: 'и', sounds: 'ɪ' },
  // Not for a weak vowel at the end, as in "America".
  { text: 'ө', sounds: 'ɵ', length: 'short', notAtEnd: true }, { text: 'өө', sounds: 'ɵ', length: 'long', leaves: after('ө') }, ...vowel('ө', 'o', { penalty: 0.1 }),
  same('а', 'a'), same('а', 'ə'), same('и', 'ɪ'), same('и', 'i'), same('э', 'ɘ'), same('э', 'ɛ'),
  // A short vowel after the first one is hardly heard, whichever it is.
  { text: 'э', sounds: 'ə', notAtEnd: true, penalty: 0.05 }, { text: 'а', sounds: 'ə', after: ['start'], penalty: 0.1 },
  { text: 'а', sounds: 'ə', atEnd: true, penalty: 0.15 },

  // The end of a diphthong: "тайм", "хаус".
  ...['ɨ', 'ɯ'].map((sounds): Grapheme => ({ text: 'ы', sounds, after: CONSONANT })),
  { text: 'й', sounds: 'j', after: AFTER_VOWEL, leaves: AFTER_J }, { text: 'у', sounds: 'w', after: AFTER_VOWEL, notAfter: [AFTER_FRONT, ...[...'эиү'].map(after)] },
  { text: 'эй', sounds: 'e j' }, { text: 'оу', sounds: 'o w', strict: true },

  { text: 'ю', sounds: 'j u' }, { text: 'ю', sounds: 'j ʊ' }, { text: 'я', sounds: 'j a' }, { text: 'ё', sounds: 'j ɔ', after: APART }, { text: 'ё', sounds: 'j o', after: APART, penalty: 0.1 },
  { text: 'е', sounds: 'j ɛ', after: APART }, { text: 'е', sounds: 'j e', after: APART }, { text: 'е', sounds: 'j ə', after: APART, penalty: 0.05 },
  { text: 'и', sounds: 'j i', after: ['start'], penalty: 0.05 }, { text: 'ю', sounds: 'j y', after: APART, penalty: 0.12 },
  { text: 'е', sounds: 'j ɘ', after: APART, penalty: 0.1 }, { text: 'е', sounds: 'j ɪ', after: APART, penalty: 0.1 },
  // After a consonant, и leads to the next vowel, as in "миллион".
  { text: 'и', sounds: 'j', after: CONSONANT, notAtEnd: true, penalty: 0.05 },
  // As in "Австрали" and "Итали", which have no a at the end.
  { text: 'иа', sounds: 'i ə', atEnd: true, penalty: 0.12 },

  // For ü and ö, as in "Мюнхен" and "Гёте".
  { text: 'ю', sounds: 'y', after: CONSONANT, penalty: 0.12 }, { text: 'ү', sounds: 'y', after: APART, penalty: 0.12 }, ...vowel('ө', 'ø', { penalty: 0.05 }),
  // The weak e of German endings.
  { text: 'э', sounds: 'ɘ', penalty: 0.05 },
];

export const cyrillicMongolian: ScriptPack = {
  lang: 'mn-Cyrl',
  follows: ALL_LETTERS,
  // The other vowels of a word decide between о and ө or у and ү, and the place in it where й stands.
  favoured: 'цюяё',
  graphemes: [
    ...graphemes.map((one) => (/^[эи]$/.test(one.text) ? { ...one, leaves: AFTER_FRONT } : one)).map((one) => (/^[аоэиүө]/.test(one.text) ? { ...one, notAfter: [after(one.text[0]!), ...(one.text[0] === 'э' ? [AFTER_J] : [])] } : one)),
    ...['ɛ', 'e', 'ɘ'].map((sounds): Grapheme => ({ text: 'э', sounds, after: [AFTER_J], penalty: 0.2 })),
  ],
};
