import { DROPS_R, type Grapheme, type Position, type ScriptPack } from '../script-pack.ts';

// How loanwords are written follows the rules of 1986 on the spelling of loanwords (외래어 표기법).
// Letters that sound the same, such as ㅐ and ㅔ, are not up for choice there, so the pack is `distinct`.
// The rules differ by language. Those for English are its own; the others, given for German, are what most languages have.
// The letters of a syllable are found one by one; the engine puts them together to a block: ᄏ, ᅢ and ᆺ to 캣.

/** A first consonant, which needs a vowel. The others differ in how that vowel is written or read. */
const FIRST: Position = '~first';
/** n, m and r, after which the "-al" of "signal" is "널", not "늘" as in "애플". */
const FIRST_VOICED: Position = '~first-voiced';
const FIRST_S: Position = '~first-s';
const FIRST_SH: Position = '~first-sh';
/** k, g and h, which form one syllable with a w: "쿼터", but "스위트". */
const FIRST_BACK: Position = '~first-back';
/** ㅈ and ㅊ, after which the j of a vowel is not heard, so that it needs a syllable: "나치온". */
const FIRST_J: Position = '~first-j';
/** A syllable without a last consonant. Only a short vowel can come before a stop: "캣", but "케이크". */
const SHORT: Position = '~short';
const LONG: Position = '~long';
/** The vowel ㅡ or ㅣ that a consonant gets when it has none. It takes no last consonant, except after the r of German: "아름". */
const ADDED: Position = '~added';
const ROLLED: Position = '~rolled';
/** Syllables with a last consonant. A stop before n, m, r or l would be read as a nasal, and before a vowel all but ㅇ move over to it. */
const STOPPED: Position = '~stopped';
const CLOSED: Position = '~closed';
const NG: Position = '~ng';

const PLAIN = [FIRST, FIRST_VOICED, FIRST_BACK, FIRST_J];
const FIRSTS = [...PLAIN, FIRST_S, FIRST_SH];
const OPEN = [SHORT, LONG];
/** Where the next syllable can begin. */
const DONE: Position[] = ['start', SHORT, LONG, ADDED, ROLLED, STOPPED, CLOSED, NG];
const NOT_STOPPED = DONE.filter((position) => position !== STOPPED);

/** The first letter of a syllable that begins with its vowel. */
const NONE = 'ᄋ';

const first = (text: string, sounds: string, penalty = 0, leaves = FIRST, after = DONE): Grapheme =>
  ({ text, sounds, after, leaves, penalty, notAtEnd: true, strict: true });

/** f, v and th: Korean has no sound that is close, but there is a usual letter. */
const FAR = 0.45;
const firsts: Grapheme[] = [
  // ㄱ, ㄷ, ㅂ and ㅈ are only voiced within a word.
  first('ᄀ', 'ɡ', 0.05, FIRST_BACK), first('ᄏ', 'k', 0, FIRST_BACK), first('ᄒ', 'h', 0, FIRST_BACK),
  first('ᄃ', 'd', 0.05), first('ᄐ', 't'), first('ᄇ', 'b', 0.05), first('ᄑ', 'p'),
  first('ᄉ', 's', 0, FIRST_S), first('ᄉ', 'ɕ', 0, FIRST_SH),
  first('ᄌ', 'd͡ ʑ', 0.05, FIRST_J), first('ᄌ', 'ʑ', 0, FIRST_J), first('ᄎ', 't͡ ɕ', 0, FIRST_J),
  // There is no z, and ㅅ would have no voice. The others are just as far from what Korean has.
  first('ᄌ', 'z', 0.24, FIRST_J), first('ᄑ', 'f', FAR), first('ᄇ', 'v', FAR), first('ᄃ', 'ð', FAR), first('ᄉ', 'θ', 0.42),
  // The z and pf of German: "차이트" for "Zeit".
  first('ᄎ', 't͡ s', 0.09, FIRST_J), { ...first('ᄎ', 't͡ s', 0.09, FIRST_J, ['start']), strict: false }, first('ᄑ', 'p f', 0.25),
  first('ᄂ', 'n', 0, FIRST_VOICED, NOT_STOPPED), first('ᄆ', 'm', 0, FIRST_VOICED, NOT_STOPPED),
  first('ᄅ', 'ɾ', 0, FIRST_VOICED, NOT_STOPPED),
  // An l is written twice between vowels, or it would be read as an r: "멜로디".
  first('ᆯᄅ', 'l', 0, FIRST_VOICED, [...OPEN, ADDED, ROLLED]),
];

/** How far the usual letter for a vowel is from it, where Korean has none that is close. */
const USUAL = 0.15;
/** Letters by the vowels they stand for: alone, after j and after w. */
const VOWELS: readonly (readonly [string, string, number])[] = [
  ['ᅡ', 'a', 0], ['ᅥ', 'ʌ', 0], ['ᅩ', 'o̞', 0], ['ᅮ', 'u', 0], ['ᅦ', 'e̞', 0], ['ᅵ', 'i', 0], ['ᅳ', 'ɯ', 0], ['ᅵ', 'ɨ', 0.1],
  // ㅐ is read like ㅔ today, but loanwords keep them apart.
  ['ᅢ', 'æ', USUAL], ['ᅥ', 'ə', USUAL], ['ᅥ', 'ɜ', USUAL], ['ᅩ', 'ɒ', 0.1],
  // Older speakers have both sounds of German.
  ['ᅱ', 'y', 0.1], ['ᅬ', 'ø', 0.1], ['ᅬ', 'œ', 0.1],
];
const J_VOWELS: typeof VOWELS = [
  ['ᅣ', 'j a', 0], ['ᅧ', 'j ʌ', 0], ['ᅭ', 'j o̞', 0], ['ᅲ', 'j u', 0], ['ᅨ', 'j e̞', 0],
  ['ᅤ', 'j æ', USUAL], ['ᅧ', 'j ɜ', USUAL], ['ᅲ', 'j y', USUAL],
];
const W_VOWELS: typeof VOWELS = [
  ['ᅪ', 'w a', 0], ['ᅯ', 'w ʌ', 0], ['ᅰ', 'w e̞', 0], ['ᅱ', 'w i', 0],
  ['ᅫ', 'w æ', USUAL], ['ᅯ', 'w ə', USUAL], ['ᅯ', 'w ɜ', USUAL], ['ᅯ', 'w o̞', USUAL],
];

/** A short and a long vowel. In American, the one of "hot" is marked as long, but counts as short: "핫". */
function vowel(text: string, sounds: string, penalty: number, after: Position[]): Grapheme[] {
  const either = { text, sounds, penalty, after, full: true, strict: true };
  const long: Grapheme = { ...either, length: 'long', leaves: LONG };
  return [
    { ...either, length: 'short', leaves: SHORT },
    ...(sounds.endsWith('ɑ') ? [{ ...long, leaves: SHORT, only: ['en-us'] as const }, { ...long, except: ['en-us'] as const }] : [long]),
  ];
}
/** After a first consonant and without one. An r after a close vowel is read as another vowel: "이어" for "ear". */
const both = (text: string, sounds: string, penalty: number, before: Position[], alone: Position[]): Grapheme[] => [
  ...vowel(text, sounds, penalty, before), ...vowel(NONE + text, sounds, penalty, alone),
  ...(/[iu]$|e̞$/.test(sounds) ? [[text, before], [NONE + text, alone]] as const : []).map(([letters, after]): Grapheme => (
    { text: `${letters}어`, sounds: `${sounds} ɹ`, after: [...after], leaves: LONG, penalty: Math.hypot(penalty, 0.2), strict: true, only: DROPS_R })),
];

const BEFORE_VOWEL: Position[] = ['start', SHORT, LONG, NG];
const BEFORE_J = [...BEFORE_VOWEL, ADDED, ROLLED];
/** As in "올웨이즈". A stop gets a vowel there: "네트워크". */
const BEFORE_W = [...BEFORE_J, CLOSED];

const vowels: Grapheme[] = [
  ...VOWELS.concat([['ᅡ', 'ɑ', 0.13]]).flatMap(([text, sounds, penalty]) => both(text, sounds, penalty,
    // ㅅ before ㅣ is the one of "she".
    sounds === 'i' || sounds === 'y' ? PLAIN : [...PLAIN, FIRST_S], BEFORE_VOWEL)),
  ...vowel('ᅵ', 'i', 0.2, [FIRST_S]), ...vowel('ᅱ', 'y', 0.2, [FIRST_S]),
  ...J_VOWELS.flatMap(([text, sounds, penalty]) => [
    ...both(text, sounds, penalty, [FIRST, FIRST_VOICED, FIRST_S, FIRST_BACK], []).map((grapheme) => (sounds === 'j u' ? grapheme : { ...grapheme, only: ['en'] as const })),
    ...both(text, sounds, penalty, [], BEFORE_J),
  ]),
  // But not after ñ and the like: "세뇨르".
  ...J_VOWELS.flatMap(([text, sounds, penalty]) => vowel(text, sounds.replace('j', 'ʝ'), penalty, [FIRST, FIRST_VOICED, FIRST_S, FIRST_BACK])),
  // Nor is a w its own syllable after k and g only: "부에노스" for "Buenos".
  ...([['ᅮ아', 'a'], ['ᅮ에', 'e̞'], ['ᅮ이', 'i'], ['ᅮ오', 'o̞']] as const).flatMap(([text, sound]) => (
    vowel(text, `w ${sound}`, 0.03, [FIRST, FIRST_VOICED, FIRST_S]).map((grapheme) => ({ ...grapheme, except: ['en', 'de'] as const })))),
  // Other languages have an i there, except before u: "이디오트" for "Idiot", but "콤퓨터".
  ...([['ᅵ아', 'a'], ['ᅵ오', 'o̞'], ['ᅵ에', 'e̞']] as const).flatMap(([text, sound]) => (
    vowel(text, `j ${sound}`, 0.03, [FIRST, FIRST_VOICED, FIRST_S, FIRST_BACK]).map((grapheme) => ({ ...grapheme, except: ['en'] as const })))),
  ...([['ᅵ아', 'a'], ['ᅵ어', 'ʌ'], ['ᅵ오', 'o̞'], ['ᅮ', 'u'], ['ᅵ에', 'e̞']] as const).flatMap(([text, sound]) => vowel(text, `j ${sound}`, 0.03, [FIRST_J])),
  ...W_VOWELS.flatMap(([text, sounds, penalty]) => both(text, sounds, penalty, [FIRST_BACK], BEFORE_W)),
  // The sound of "she" is ㅅ with the vowels that otherwise follow a j: "쇼핑".
  ...J_VOWELS.filter(([, sounds]) => sounds !== 'j y').flatMap(([text, sounds, penalty]) => vowel(text, sounds.slice(2), penalty, [FIRST_SH])),
  ...([['ᅵ', 'i', 0], ['ᅣ', 'ɑ', 0.13], ['ᅧ', 'ə', USUAL], ['ᅱ', 'y', 0.1], ['ᅬ', 'ø', 0.1], ['ᅬ', 'œ', 0.1]] as const).flatMap(([text, sounds, penalty]) => vowel(text, sounds, penalty, [FIRST_SH])),
  ...([['ᅵ어', 'i ɹ'], ['ᅨ어', 'e̞ ɹ'], ['ᅲ어', 'u ɹ']] as const).map(([text, sounds]): Grapheme => ({ text, sounds, after: [FIRST_SH], leaves: LONG, penalty: 0.2, only: DROPS_R })),
  // Korean has no ji and wu: "이스트" for "yeast", "우드" for "wood".
  ...both('ᅵ', 'j i', 0.08, FIRSTS, BEFORE_J), ...both('ᅮ', 'w u', 0.08, FIRSTS, BEFORE_W),
  // As in "플레이어", "파이어" and "밀리언".
  ...vowel('이어', 'j ə', 0.13, OPEN), ...vowel('ᅵ어', 'j ə', 0.13, FIRSTS), ...vowel('여', 'j ə', USUAL, ['start', NG, ADDED, ROLLED]),
  { text: '즐', sounds: 'z ə l', after: DONE, leaves: CLOSED, penalty: 0.27 },
  // As in "레귤러" and "앰뷸런스".
  { text: 'ᅲᆯᄅ', sounds: 'j ə l', after: [FIRST, FIRST_BACK], leaves: FIRST_VOICED, penalty: 0.13, notAtEnd: true, strict: true },
  // The same in German: "파밀리에" for "Familie", "프라우엔" for "Frauen".
  ...vowel('ᅵ에', 'j ɘ', 0.06, FIRSTS), ...vowel('이에', 'j ɘ', 0.06, OPEN), ...vowel('우에', 'w ɘ', 0.06, OPEN),
  // The one of "boat" is a plain ㅗ: "보트".
  ...['o w', 'ɞ w'].flatMap((sounds): Grapheme[] => [
    { text: 'ᅩ', sounds, after: [...PLAIN, FIRST_S], leaves: LONG, penalty: 0.05, only: ['en', 'pt'] },
    { text: 'ᅭ', sounds, after: [FIRST_SH], leaves: LONG, penalty: 0.05, only: ['en', 'pt'] },
    { text: '오', sounds, after: BEFORE_VOWEL, leaves: LONG, penalty: 0.05, only: ['en', 'pt'] },
  ]),
  // The "-er" of German after a vowel: "비어" for "Bier".
  { text: '어', sounds: 'ɐ', after: OPEN, leaves: LONG, penalty: 0.04 },
  // The end of other diphthongs.
  { text: '이', sounds: 'j', after: [SHORT], leaves: LONG, penalty: 0.08 },
  { text: '우', sounds: 'w', after: [SHORT], leaves: LONG, penalty: 0.08 },
  // "애플" and "테이블": hardly a vowel at all.
  { text: 'ᅳᆯ', sounds: 'ə l', after: [FIRST, FIRST_BACK, FIRST_S], leaves: CLOSED, penalty: 0.12 },
];

const lasts: Grapheme[] = [
  { text: 'ᆫ', sounds: 'n', after: [...OPEN, ROLLED], leaves: CLOSED },
  { text: 'ᆷ', sounds: 'm', after: [...OPEN, ROLLED], leaves: CLOSED },
  // As in "디든트".
  ...([['ᆫ', 'n'], ['ᆷ', 'm'], ['ᆯ', 'l']] as const).map(([text, sounds]): Grapheme => ({ text, sounds, after: [ADDED], leaves: CLOSED, penalty: 0.15 })),
  { text: 'ᆼ', sounds: 'ŋ', after: OPEN, leaves: NG },
  { text: 'ᆯ', sounds: 'l', after: [...OPEN, ROLLED], leaves: CLOSED },
  // ㅅ is read as a t at the end of a syllable. Only English has it at the end of a word: "슈타트".
  ...([['ᆨ', 'k'], ['ᆺ', 't'], ['ᆸ', 'p']] as const).flatMap(([text, sounds]): Grapheme[] => [
    { text, sounds, after: [SHORT], leaves: STOPPED, only: ['en'] },
    { text, sounds, after: [SHORT], leaves: STOPPED, except: ['en'], notAtEnd: true },
  ]),
  // As in "필름".
  { text: 'ᆯ름', sounds: 'l m', after: OPEN, leaves: CLOSED, penalty: 0.2 },
  { text: 'ᆯ른', sounds: 'l n', after: OPEN, leaves: CLOSED, penalty: 0.2 },
];

/** Consonants without a vowel get one. It is close and short, and hardly heard after a voiceless sound. */
const WHISPERED = 0.2;
/** Less than what a voiced sound loses at the end of a syllable: "zigzag" is "지그재그". */
const HEARD = 0.24;
const alone: Grapheme[] = ([
  ['크', 'k', WHISPERED], ['트', 't', WHISPERED], ['프', 'p', WHISPERED], ['스', 's', WHISPERED], ['흐', 'x', WHISPERED], ['히', 'ç', WHISPERED],
  ['치', 't͡ ɕ', WHISPERED], ['그', 'ɡ', HEARD], ['드', 'd', HEARD], ['브', 'b', HEARD], ['지', 'd͡ ʑ', HEARD], ['지', 'ʑ', HEARD],
  ['즈', 'z', 0.31], ['프', 'f', FAR], ['브', 'v', FAR], ['드', 'ð', FAR], ['스', 'θ', 0.42], ['프', 'p f', 0.3], ['츠', 't͡ s', WHISPERED],
  // As in "캐츠" and "키즈".
  ['츠', 't s', 0.18], ['즈', 'd z', HEARD],
] as const).map(([text, sounds, penalty]) => ({ text, sounds, after: DONE, leaves: ADDED, penalty, strict: true }));

/** An r before a consonant or at the end must not become an l: "바르셀로나" for "Barcelona". */
const rolledR = ['ɾ', 'r'].map((sounds): Grapheme => ({ text: '르'.normalize('NFD'), sounds, after: NOT_STOPPED, leaves: ROLLED, penalty: 0.14 }));

export const hangulKorean: ScriptPack = {
  lang: 'ko',
  follows: ['a$', 'e', 'i', 'ir', 'i$'],
  doubled: 'nasals',
  distinct: true,
  example: '가나다',
  additions: {
    // The schwa of French, as in "르누아르" for "Renoir".
    // And "oi", as in "트루아" for "trois" and "부아" for "voir".
    fr: [...vowel('ᅳ', 'ə', 0.13, [...PLAIN, FIRST_S]), ...vowel('루아', 'ʁ w a', 0.1, NOT_STOPPED), ...vowel('부아', 'v w a', FAR, DONE)].map((grapheme) => ({ ...grapheme, text: grapheme.text.normalize('NFD') })),
    es: rolledR,
    // An ㅏ even without stress: "마리아" for "Maria".
    pt: [...rolledR, ...[...vowel('ᅡ', 'ɐ', 0, [...PLAIN, FIRST_S]), ...vowel('아', 'ɐ', 0, OPEN), ...vowel('ᅪ', 'w ɐ', 0, PLAIN)].map((grapheme) => ({ ...grapheme, text: grapheme.text.normalize('NFD') }))],
  },
  graphemes: ([
    ...firsts, ...vowels, ...lasts, ...alone,
    // "플래시", but "슈러브"; in German always "슈": "멘슈".
    { text: '시', sounds: 'ɕ', after: DONE, leaves: ADDED, penalty: WHISPERED, atEnd: true, only: ['en'] },
    { text: '슈', sounds: 'ɕ', after: DONE, leaves: ADDED, penalty: WHISPERED, notAtEnd: true, only: ['en'] },
    { text: '슈', sounds: 'ɕ', after: DONE, leaves: ADDED, penalty: WHISPERED, except: ['en'] },
    { text: '므', sounds: 'm', after: NOT_STOPPED, leaves: ADDED, penalty: 0.4 },
    { text: '느', sounds: 'n', after: NOT_STOPPED, leaves: ADDED, penalty: 0.4 },
    // The r of German before a consonant: "카를" for "Karl".
    ...['ʁ', 'ɾ', 'r'].map((sounds): Grapheme => ({ text: '르', sounds, after: NOT_STOPPED, leaves: ROLLED, penalty: HEARD })),
    // The one of English is dropped there, as in "파트", or read as a vowel, as in "이어".
    { text: '', sounds: 'ɹ', after: OPEN, leaves: LONG, penalty: 0.25, only: DROPS_R },
  ] satisfies Grapheme[] as Grapheme[]).map((grapheme) => ({ ...grapheme, text: grapheme.text.normalize('NFD') })),
};
