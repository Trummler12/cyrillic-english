import { ALL_LETTERS, ENGLISH_TH, type Grapheme, type Position, type ScriptPack, SPANISH_Z } from '../script-pack.ts';

// Uzbek Cyrillic has familiar letters for other sounds: ж is the j of "jazz", о the vowel of "hot", and ў the one that
// other languages write as o. This pack goes by these sounds, not by loanwords taken over from Russian.

/** After и, which leads to the next vowel by itself: "Австралия". */
const AFTER_I: Position = '~after-i';
/** After й, where an э would only spell out what е says by itself. */
const AFTER_J: Position = '~after-j';
/** After ц, a j is an и: "Венеция", "национал". */
const AFTER_TS: Position = '~after-ts';
const APART: Position[] = ['start', 'vowel'];
const CONSONANT: Position[] = ['consonant', AFTER_TS];

const graphemes: Grapheme[] = [
  // Soft consonants before no vowel, as in the Spanish "Севилья" or the Hungarian "Надь".
  ...Object.entries({ нь: 'ɲ', ль: 'ʎ', ть: 'c', дь: 'ɟ' }).map(([text, sounds]): Grapheme => ({ text, sounds })),
  // As in the Portuguese "conhecido", where no ь is needed.
  { text: 'и', sounds: 'ʝ ɨ', after: CONSONANT, leaves: AFTER_I },
  ...['ʝ ɔ', 'ʝ o'].map((sounds): Grapheme => ({ text: 'ьо', sounds, after: CONSONANT })),
  // After a soft consonant, no j of its own is heard.
  ...Object.entries({ 'ʲ ɛ': 'е', 'ʲ e': 'е', 'ʲ ɔ': 'ё', 'ʲ o': 'ё', 'ʲ u': 'ю', 'ʲ a': 'я', 'ʲ ə': 'я' }).map(([sounds, text]): Grapheme => ({ text, sounds, after: CONSONANT })),
  ...Object.entries({
    п: 'p', б: 'b', т: 't', д: 'd', к: 'k', г: 'ɡ', ғ: 'ɣ', ф: 'f', в: 'v', с: 's', з: 'z', ш: 'ʃ', х: 'x', ҳ: 'h',
    ч: 't͡ ʃ', ж: 'd͡ ʒ', м: 'm', н: 'n', л: 'l', р: 'r',
  }).map(([text, sounds]): Grapheme => ({ text, sounds })),
  ...ENGLISH_TH,
  // In foreign words, as in "журнал".
  { text: 'ж', sounds: 'ʒ', penalty: 0.02 },
  { text: 'ц', sounds: 't͡ s', leaves: AFTER_TS },
  // As in "денгиз" and "янги".
  { text: 'нг', sounds: 'ŋ', after: ['vowel', AFTER_I, AFTER_J] },
  ...Object.entries({ нг: 'ŋ ɡ', нк: 'ŋ k' }).map(([text, sounds]): Grapheme => ({ text, sounds, after: ['vowel', AFTER_I, AFTER_J] })),
  // Not after a consonant.
  { text: 'н', sounds: 'ŋ', after: CONSONANT, penalty: 0.1 },
  // A nasal vowel, which has no г to be heard: "Франсуа", "Жан".
  { text: 'н', sounds: 'ɴ', after: ['vowel', AFTER_I, AFTER_J] },
  // "Вашингтон", "вақт".
  { text: 'в', sounds: 'w', leaves: 'consonant' },

  { text: 'а', sounds: 'a', notAfter: [AFTER_I, AFTER_J] },
  { text: 'а', sounds: 'æ', notAfter: [AFTER_I, AFTER_J] },
  { text: 'а', sounds: 'ɑ', notAfter: [AFTER_I, AFTER_J], penalty: 0.02, except: ['hu'] },
  { text: 'о', sounds: 'ɒ', notAfter: [AFTER_J] },
  { text: 'о', sounds: 'ɔ', notAfter: [AFTER_J], penalty: 0.02 },
  { text: 'ў', sounds: 'o' },
  // As in "кўл", which is "göl" in Turkish, and "кун", which is "gün".
  { text: 'ў', sounds: 'ø', penalty: 0.1 },
  { text: 'у', sounds: 'u', notAfter: [AFTER_J] },
  { text: 'у', sounds: 'y', notAfter: [AFTER_J], penalty: 0.1 },
  { text: 'и', sounds: 'i', leaves: AFTER_I },
  // The weak vowel of "билан".
  { text: 'и', sounds: 'ɨ', leaves: AFTER_I, penalty: 0.02 },
  { text: 'и', sounds: 'ɯ', leaves: AFTER_I, penalty: 0.08 },
  { text: 'а', sounds: 'ə', notAfter: [AFTER_I, AFTER_J], penalty: 0.08 },
  // As in "Австралия", and in the diphthong of the British "here".
  { text: 'я', sounds: 'ə', after: [AFTER_I], penalty: 0.1 },
  { text: 'я', sounds: 'a', after: [AFTER_I], penalty: 0.02 },
  // At the start of a word and after a vowel, е begins with a j, so that э stands there.
  ...['ɛ', 'e'].flatMap((sounds): Grapheme[] => [{ text: 'е', sounds, after: [...CONSONANT, AFTER_I] }, { text: 'э', sounds, after: APART }]),

  { text: 'й', sounds: 'j', after: [...APART, AFTER_I], leaves: AFTER_J },
  { text: 'и', sounds: 'j', after: CONSONANT, leaves: AFTER_I, notAtEnd: true, penalty: 0.05 },
  ...([['ю', 'j u'], ['ю', 'j y'], ['я', 'j a'], ['ё', 'j ɒ'], ['ё', 'j ɔ'], ['е', 'j ɛ'], ['е', 'j e'], ['я', 'j ə']] as const).flatMap(([text, sounds]): Grapheme[] => {
    const unstressed = sounds === 'j ə';
    return [{ text, sounds, after: [...APART, AFTER_I], unstressed }, { text: `ь${text}`, sounds, after: ['consonant'], unstressed }];
  }),
  // As in "йўл" and "бульон".
  ...['j o', 'j ø'].flatMap((sounds): Grapheme[] => [{ text: 'йў', sounds, after: [...APART, AFTER_I] }, { text: 'ьо', sounds, after: ['consonant'], penalty: 0.02 }]),
];

/** The short a of Hungarian is an open vowel with round lips, unlike the long one: "оми", but "ҳаз". */
const HUNGARIAN_A: Grapheme[] = [{ text: 'о', sounds: 'ɑ', notAfter: [AFTER_J] }, { text: 'ё', sounds: 'j ɑ', after: [...APART, AFTER_I] }, ...['j ɑ', 'ʝ ɑ'].map((sounds): Grapheme => ({ text: 'ьё', sounds, after: ['consonant'] }))];
/** Where a weak vowel is an е in other scripts as well. */
const WEAK_E: Grapheme[] = [{ text: 'е', sounds: 'ə', after: [...CONSONANT, AFTER_I], penalty: 0.02 }, { text: 'э', sounds: 'ə', after: APART, penalty: 0.02 }];
/** In Slavic languages, a soft consonant only changes the vowel letter after it. Others keep ь, as in "Севилья". */
const SLAVIC_SOFT: Grapheme[] = Object.entries({ ɛ: 'е', e: 'е', ɔ: 'ё', o: 'ё', u: 'ю', a: 'я' }).map(([vowel, text]): Grapheme => ({ text, sounds: `ʝ ${vowel}`, after: CONSONANT }));

export const cyrillicUzbek: ScriptPack = {
  lang: 'uz-Cyrl',
  follows: ALL_LETTERS,
  // The place in a word decides between letters such as ў and о, so that none of them is up for choice.
  distinct: true,
  // As in "Семаранг" and "Рено".
  additions: { cs: SLAVIC_SOFT, hr: SLAVIC_SOFT, mk: SLAVIC_SOFT, pl: SLAVIC_SOFT, sk: SLAVIC_SOFT, sr: SLAVIC_SOFT, ...SPANISH_Z, fr: WEAK_E, hu: HUNGARIAN_A, id: WEAK_E, ro: WEAK_E },
  graphemes,
};
