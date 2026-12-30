import { ALL_LETTERS, ENGLISH_TH, type Grapheme, type Position, type ScriptPack } from '../script-pack.ts';

// Kyrgyz writes long vowels twice, as in "Ысык-Көл" and "тоо", and has letters for ng, ö and ü. Like the packs for
// Kazakh and Mongolian, this one goes by the sounds of the letters, not by loanwords taken over from Russian.

/** After a vowel written twice, where the same one is not written a third time. */
const after = (text: string): Position => `~after-${text}`;
/** After й, where an э would only spell out what е says by itself. */
const AFTER_J: Position = '~after-j';
/** After и, which leads to the next vowel by itself: "кино", but "ие". */
const AFTER_I: Position = '~after-short-i';
/** After у for a w, where another у would look like a long one. */
const AFTER_W: Position = '~after-w';
const AFTER_VOWEL: Position[] = ['vowel', AFTER_J, AFTER_I, AFTER_W, ...[...'аоэеиуүөы'].map(after)];
const APART: Position[] = ['start', ...AFTER_VOWEL];
const CONSONANT: Position[] = ['consonant'];

/** A vowel, written twice where it is long. */
const vowel = (text: string, sounds: string, limits: Partial<Grapheme> = {}): Grapheme[] => [
  { text, sounds, length: 'short', ...limits }, { text: text + text, sounds, length: 'long', ...limits, leaves: after(text) },
];
/** After a consonant е stands for the same vowel as э elsewhere. */
const e = (sounds: string, limits: Partial<Grapheme> = {}): Grapheme[] => [
  ...vowel('э', sounds, { after: APART, notAfter: [AFTER_J, AFTER_I, after('и')], ...limits }), ...vowel('е', sounds, { after: [...CONSONANT, AFTER_I, after('и')], ...limits }),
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
    п: 'p', б: 'b', т: 't', д: 'd', к: 'k', г: 'ɡ', ф: 'f', в: 'v', с: 's', з: 'z', ш: 'ʃ', х: 'x', ц: 't͡ s', ч: 't͡ ʃ', м: 'm', н: 'n', л: 'l', р: 'r',
  }).map(([text, sounds]): Grapheme => ({ text, sounds })),
  { text: 'х', sounds: 'h', penalty: 0.05 },
  // Read as in "jazz", and the closest to the sound of "vision" too.
  { text: 'ж', sounds: 'd͡ ʒ' }, { text: 'ж', sounds: 'ʒ', penalty: 0.12 },
  // There is no th.
  ...ENGLISH_TH,
  // As in "жаңы". No word begins with it.
  { text: 'ң', sounds: 'ŋ', after: AFTER_VOWEL },

  ...vowel('а', 'a'), ...vowel('о', 'o'), ...vowel('о', 'ɔ', { penalty: 0.05 }), ...e('ɛ'), ...e('e'), ...vowel('и', 'i', { leaves: AFTER_I }), ...vowel('у', 'u'),
  ...vowel('ү', 'y'), { text: 'ү', sounds: 'ʏ' }, ...vowel('ө', 'ø'), ...vowel('ө', 'ɵ', { penalty: 0.02 }),
  { text: 'и', sounds: 'ɪ', leaves: AFTER_I }, { text: 'у', sounds: 'ʊ' },
  // The weak vowel of "кыз", also at the end of a word, as in "жакшы".
  ...['ɨ', 'ɯ'].map((sounds): Grapheme => ({ text: 'ы', sounds, notAfter: [AFTER_J, AFTER_I, after('и')] })),
  { text: 'ы', sounds: 'ə', notAfter: [AFTER_J], notAtEnd: true, penalty: 0.05 }, { text: 'ы', sounds: 'ə', notAfter: [AFTER_J, AFTER_I, after('и')], atEnd: true, penalty: 0.05 },
  // As in "Австралия". A stressed ɪə is a diphthong, as in "here".
  { text: 'ия', sounds: 'i ə', atEnd: true, penalty: 0.12 }, { text: 'ия', sounds: 'ɪ ə', atEnd: true, unstressed: true, penalty: 0.12 }, { text: 'иы', sounds: 'ɪ ə', atEnd: true, penalty: 0.13 }, 
  // "Мария", but "инициатива".
  { text: 'ия', sounds: 'i a', atEnd: true },
  same('а', 'a'), same('а', 'ə'), same('и', 'ɪ'), same('и', 'i'), same('е', 'ɘ'), same('э', 'ɘ'), same('у', 'ʊ'),

  // As in "уикенд" and "хаус". Before another у it is в, as in "Голливуд".
  { text: 'у', sounds: 'w', leaves: AFTER_W }, { text: 'ву', sounds: 'w ʊ', penalty: 0.08 }, { text: 'вуу', sounds: 'w u', penalty: 0.08, leaves: after('у') },
  { text: 'й', sounds: 'j', after: AFTER_VOWEL, leaves: AFTER_J }, { text: 'эй', sounds: 'e j', after: APART, notAfter: [AFTER_J, AFTER_I, after('и')], leaves: AFTER_J }, { text: 'ей', sounds: 'e j', after: [...CONSONANT, AFTER_I, after('и')], leaves: AFTER_J },
  { text: 'оу', sounds: 'o w', leaves: AFTER_W },

  { text: 'ю', sounds: 'j u' }, { text: 'ю', sounds: 'j ʊ', only: ['en'] }, { text: 'ю', sounds: 'j ʊ', after: APART, except: ['en'] }, { text: 'я', sounds: 'j a' }, { text: 'ё', sounds: 'j ɔ', after: APART }, { text: 'ё', sounds: 'j o', after: APART, penalty: 0.05 },
  { text: 'е', sounds: 'j ɛ', after: APART }, { text: 'е', sounds: 'j e', after: APART }, { text: 'е', sounds: 'j ɘ', after: APART, penalty: 0.1 },
  { text: 'йы', sounds: 'j ə', after: APART, only: ['en'] }, { text: 'йи', sounds: 'j ɪ', after: APART }, { text: 'йи', sounds: 'j i', after: APART },
  ...['j y', 'j ʏ'].map((sounds): Grapheme => ({ text: 'ю', sounds, after: APART, penalty: 0.05 })),
  // After a consonant, и leads to the next vowel, as in "миллион".
  { text: 'и', sounds: 'j', after: CONSONANT, leaves: AFTER_I, notAtEnd: true, penalty: 0.05 },
  { text: 'э', sounds: 'ɛ', after: [AFTER_J], penalty: 0.2 },

  // The weak e of German endings.
  { text: 'е', sounds: 'ɘ', after: [...CONSONANT, AFTER_I, after('и')], penalty: 0.1 }, { text: 'э', sounds: 'ɘ', after: APART, notAfter: [AFTER_J, AFTER_I, after('и')], penalty: 0.1 },
];

export const cyrillicKyrgyz: ScriptPack = {
  lang: 'ky-Cyrl',
  follows: ALL_LETTERS,
  // The place in a word decides where й and э stand.
  favoured: 'цыюяё',
  graphemes: graphemes.map((one) => (/^[аоэеиуүө]/.test(one.text) ? { ...one, notAfter: [...new Set([...(one.notAfter ?? []), after(one.text[0]!), ...(one.text[0] === 'у' ? [AFTER_W] : [])])] } : one)),
};
