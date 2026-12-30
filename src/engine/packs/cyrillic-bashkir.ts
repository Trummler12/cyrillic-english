import { ALL_LETTERS, type Grapheme, type Position, type ScriptPack } from '../script-pack.ts';

// Bashkir is the only Cyrillic with letters for both sounds of the English th, ҫ and ҙ. Like the packs for Kazakh and
// Kyrgyz, this one goes by the sounds of its own letters, not by loanwords taken over from Russian.

/** After и, which leads to the next vowel by itself: "ғилми", "Рәсия". */
const AFTER_I: Position = '~after-i';
/** After й, where an э would only spell out what е says by itself. */
const AFTER_J: Position = '~after-j';
/** After у, which is never written twice. */
const AFTER_U: Position = '~after-u';
const APART: Position[] = ['start', 'vowel', AFTER_U];
/** After ц, a j is an и: "Венеция", "национал". */
const AFTER_TS: Position = '~after-ts';
const CONSONANT: Position[] = ['consonant', AFTER_TS];

const graphemes: Grapheme[] = [
  // Soft consonants before no vowel, as in the Spanish "Севилья" or the Hungarian "Надь".
  ...Object.entries({ нь: 'ɲ', ль: 'ʎ', ть: 'c', дь: 'ɟ' }).map(([text, sounds]): Grapheme => ({ text, sounds })),
  // As in the Portuguese "conhecido", where ь would be followed by an ы.
  { text: 'и', sounds: 'ʝ ɨ', after: CONSONANT, leaves: AFTER_I },
  ...['ʝ ɔ', 'ʝ o'].map((sounds): Grapheme => ({ text: 'ьо', sounds, after: CONSONANT })),
  // After a soft consonant, no j of its own is heard.
  ...Object.entries({ 'ʲ ɛ': 'е', 'ʲ e': 'е', 'ʲ ɔ': 'ё', 'ʲ o': 'ё', 'ʲ u': 'ю', 'ʲ a': 'я', 'ʲ ə': 'я' }).map(([sounds, text]): Grapheme => ({ text, sounds, after: CONSONANT })),
  ...Object.entries({
    п: 'p', б: 'b', т: 't', д: 'd', к: 'k', г: 'ɡ', ғ: 'ɣ', ф: 'f', в: 'v', ҫ: 'θ', ҙ: 'ð', с: 's', з: 'z', ш: 'ʃ', ж: 'ʒ', х: 'x', һ: 'h',
    ч: 't͡ ʃ', дж: 'd͡ ʒ', м: 'm', н: 'n', л: 'l', р: 'r',
  }).map(([text, sounds]): Grapheme => ({ text, sounds })),
  { text: 'ц', sounds: 't͡ s', leaves: AFTER_TS },
  // As in "яңы". No word begins with it.
  { text: 'ң', sounds: 'ŋ', after: ['vowel', AFTER_I, AFTER_J, AFTER_U] },
  // Nor does it follow a consonant.
  { text: 'н', sounds: 'ŋ', after: CONSONANT, penalty: 0.1 },

  { text: 'а', sounds: 'a', notAfter: [AFTER_I, AFTER_J] },
  { text: 'ә', sounds: 'æ', notAfter: [AFTER_J] },
  { text: 'о', sounds: 'o', notAfter: [AFTER_J] },
  { text: 'о', sounds: 'ɔ', notAfter: [AFTER_J], penalty: 0.05 },
  { text: 'у', sounds: 'u', notAfter: [AFTER_J, AFTER_U], leaves: AFTER_U },
  // One у does for both.
  { text: 'у', sounds: 'u w', notAfter: [AFTER_J, AFTER_U], leaves: AFTER_U, penalty: 0.08 },
  ...['u', 'w'].map((sounds): Grapheme => ({ text: '', sounds, after: [AFTER_U], leaves: AFTER_U, full: true, penalty: 0.08 })),
  { text: 'ө', sounds: 'ø' },
  { text: 'ө', sounds: 'ɵ', penalty: 0.02 },
  { text: 'ү', sounds: 'y' },
  { text: 'ү', sounds: 'ʏ' },
  { text: 'и', sounds: 'i', leaves: AFTER_I },
  // The weak vowel of "ҡыҙ", also at the end of a word, as in "яңы".
  ...['ɨ', 'ɯ'].map((sounds): Grapheme => ({ text: 'ы', sounds, notAfter: [AFTER_I] })),
  { text: 'ы', sounds: 'ə', notAfter: [AFTER_I, AFTER_J], penalty: 0.05 },
  // As in "Австралия", and in a diphthong that has the stress: "һия" for the British "here".
  { text: 'я', sounds: 'ə', after: [AFTER_I], penalty: 0.1 },
  { text: 'я', sounds: 'a', after: [AFTER_I], penalty: 0.02 },
  // At the start of a word and after a vowel, е begins with a j, so that э stands there.
  ...['ɛ', 'e'].flatMap((sounds): Grapheme[] => [{ text: 'е', sounds, after: [...CONSONANT, AFTER_I] }, { text: 'э', sounds, after: APART }]),

  // As in "Голливуд".
  { text: 'ву', sounds: 'w u' },
  // "Вашингтон", but "ауыл" and "Венесуэла".
  { text: 'в', sounds: 'w', after: ['start'], leaves: 'consonant' },
  { text: 'у', sounds: 'w', notAfter: ['start', AFTER_U], leaves: AFTER_U },

  { text: 'й', sounds: 'j', after: [...APART, AFTER_I], leaves: AFTER_J },
  // After a consonant, и leads to the next vowel, as in "миллион", or ь keeps the j.
  { text: 'и', sounds: 'j', after: CONSONANT, leaves: AFTER_I, notAtEnd: true, penalty: 0.05 },
  ...([['ю', 'j u'], ['я', 'j a'], ['ё', 'j ɔ'], ['ё', 'j o'], ['ё', 'j o̞'], ['е', 'j ɛ'], ['е', 'j e'], ['я', 'j ə']] as const).flatMap(([text, sounds]): Grapheme[] => {
    const unstressed = sounds === 'j ə';
    return [{ text, sounds, after: [...APART, AFTER_I], unstressed }, { text: `ь${text}`, sounds, after: ['consonant'], unstressed }];
  }),
  // As in "Бьёрн" and "Дьёрдь".
  ...['j ø', 'j œ', 'ʝ ø', 'ʝ œ'].map((sounds): Grapheme => ({ text: 'ьё', sounds, after: ['consonant'], penalty: 0.02 })),
  // As in "йәй", "йөрәк" and "йүкә".
  ...Object.entries({ йә: 'j æ', йө: 'j ø', йү: 'j y', йы: 'j ɯ' }).map(([text, sounds]): Grapheme => ({ text, sounds, after: APART })),

  // The weak e of German endings.
  { text: 'е', sounds: 'ɘ', after: [...CONSONANT, AFTER_I], unstressed: true, penalty: 0.1 },
  { text: 'э', sounds: 'ɘ', after: APART, unstressed: true, penalty: 0.1 },
];

/** Where a weak vowel is an е in other scripts as well. */
const WEAK_E: Grapheme[] = [{ text: 'е', sounds: 'ə', after: [...CONSONANT, AFTER_I], penalty: 0.02 }, { text: 'э', sounds: 'ə', after: APART, penalty: 0.02 }];

/** In Slavic languages, a soft consonant only changes the vowel letter after it. Others keep ь, as in "Севилья". */
const SLAVIC_SOFT: Grapheme[] = Object.entries({ ɛ: 'е', e: 'е', ɔ: 'ё', o: 'ё', u: 'ю', a: 'я' }).map(([vowel, text]): Grapheme => ({ text, sounds: `ʝ ${vowel}`, after: CONSONANT }));

export const cyrillicBashkir: ScriptPack = {
  lang: 'ba-Cyrl',
  follows: ALL_LETTERS,
  // The place in a word decides between letters such as е and й, so that none of them is up for choice.
  distinct: true,
  // As in "Семаранг" and "Рено".
  additions: { cs: SLAVIC_SOFT, hr: SLAVIC_SOFT, mk: SLAVIC_SOFT, pl: SLAVIC_SOFT, sk: SLAVIC_SOFT, sr: SLAVIC_SOFT, fr: WEAK_E, id: WEAK_E, ro: WEAK_E },
  graphemes,
};
