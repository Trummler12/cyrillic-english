import { DROPS_R, type Grapheme, type Position, type ScriptPack } from '../script-pack.ts';

// How loanwords are written follows the cabinet notice of 1991 on the spelling of loanwords (外来語の表記).
// Everything is given in katakana, the usual script for them; hiragana has the same syllables.

/** What a letter leaves behind: only a short vowel can come before ッ, and a dropped r depends on the vowel. */
const SHORT: Position = 'vowel';
const SHORT_CLOSE: Position = 'open';
const LONG: Position = 'hard';
const LONG_CLOSE: Position = 'soft';
const CLOSED: Position = 'consonant';
/** After a consonant with an added vowel: another vowel would be read together with it, "スイ" like "swi". */
const ADDED: Position = 'n';
/** After ン: a vowel or j would be read together with it, as in ナ and ニャ. */
const NASAL: Position = 'm';

const VOWELS = ['a', 'i', 'u', 'e̞', 'o̞'];

/** Syllables by the sounds they begin with, for a, i, u, e and o. "-" where there is none. */
const ROWS: readonly (readonly [string, string])[] = [
  ['', 'ア イ ウ エ オ'],
  ['k', 'カ キ ク ケ コ'], ['ɡ', 'ガ ギ グ ゲ ゴ'],
  ['s', 'サ - ス セ ソ'], ['z', 'ザ - ズ ゼ ゾ'],
  ['t', 'タ ティ トゥ テ ト'], ['d', 'ダ ディ ドゥ デ ド'],
  ['n', 'ナ ニ ヌ ネ ノ'], ['m', 'マ ミ ム メ モ'],
  ['h', 'ハ ヒ - ヘ ホ'], ['ɸ', 'ファ フィ フ フェ フォ'],
  ['p', 'パ ピ プ ペ ポ'], ['b', 'バ ビ ブ ベ ボ'],
  ['ɾ', 'ラ リ ル レ ロ'], ['ŋ', 'ンガ ンギ ング ンゲ ンゴ'],
  ['ɕ', 'シャ シ シュ シェ ショ'], ['t͡ ɕ', 'チャ チ チュ チェ チョ'],
  // Between vowels, the stop of ジ is mostly dropped.
  ['d͡ ʑ', 'ジャ ジ ジュ ジェ ジョ'], ['ʑ', 'ジャ ジ ジュ ジェ ジョ'],
  ['t͡ s', 'ツァ ツィ ツ ツェ ツォ'],
  ['j', 'ヤ - ユ イェ ヨ'], ['w', 'ワ ウィ - ウェ ウォ'],
  ['k w', 'クァ クィ - クェ クォ'], ['ɡ w', 'グァ - - - -'],
  ['k j', 'キャ - キュ - キョ'], ['ɡ j', 'ギャ - ギュ - ギョ'],
  ['n j', 'ニャ - ニュ - ニョ'], ['m j', 'ミャ - ミュ - ミョ'],
  ['h j', 'ヒャ - ヒュ - ヒョ'], ['ɾ j', 'リャ - リュ - リョ'],
  ['p j', 'ピャ - ピュ - ピョ'], ['b j', 'ビャ - ビュ - ビョ'],
  ['t j', '- - テュ - -'], ['d j', '- - デュ - -'], ['ɸ j', '- - フュ - -'],
];
/**
 * Written to come close to the original: ヴ is read with a b by many. スィ and ズィ are not in the notice,
 * which leaves such sounds open, but nobody would misread them; シ and ジ would be read as "she" and "gee".
 */
const V_ROWS: typeof ROWS = [['v', 'ヴァ ヴィ ヴ ヴェ ヴォ'], ['v j', '- - ヴュ - -']];
const SI_ROWS: typeof ROWS = [['s', '- スィ - - -'], ['z', '- ズィ - - -']];

/** A foreign ü is spelled like yu, as in "ミュンヘン" for "München". */
const Y_SYLLABLES = {
  '': 'ユ', k: 'キュ', ɡ: 'ギュ', s: 'スュ', z: 'ズュ', t: 'テュ', d: 'デュ', n: 'ニュ', m: 'ミュ', h: 'ヒュ', ɸ: 'フュ', v: 'ヴュ',
  p: 'ピュ', b: 'ビュ', ɾ: 'リュ', ɕ: 'シュ', 't͡ ɕ': 'チュ', 'd͡ ʑ': 'ジュ', ʑ: 'ジュ', 't͡ s': 'ツュ', j: 'ユ',
};

/** A short and a long syllable. */
function syllable(text: string, sounds: string, close: boolean, penalty = 0): Grapheme[] {
  const notAfter = 'アイウエオ'.includes(text) ? [ADDED, NASAL] : /^[ヤユヨイ]/.test(text) ? [NASAL] : undefined;
  return [
    { text, sounds, length: 'short', notAfter, leaves: close ? SHORT_CLOSE : SHORT, penalty },
    { text: `${text}ー`, sounds, length: 'long', notAfter, leaves: close ? LONG_CLOSE : LONG, penalty },
  ];
}

function rows(table: typeof ROWS, penalty = 0): Grapheme[] {
  return table.flatMap(([onset, letters]) => letters.split(' ').flatMap((text, i) => {
    if (text === '-') return [];
    const sounds = (vowel: string): string => (onset ? `${onset} ${vowel}` : vowel);
    // e, i and u are followed by ア for an r, as in "エア" and "ギア".
    const own = syllable(text, sounds(VOWELS[i]!), i === 1 || i === 2 || i === 3, penalty);
    // "フォーワード", not "フォールアード", and "ソーフトウェア"; but "スイート" and "トゥエンティ" are usual at the start.
    if (i === 2 && !['ʑ', 'ɡ'].includes(onset)) {
      const merged: Grapheme[] = ['s', 't', 'd', 'z'].includes(onset) ? own.map((grapheme) => ({ ...grapheme, after: ['start'] })) : [];
      return [...own.map((grapheme) => ({ ...grapheme, full: true })), ...merged];
    }
    // A foreign ö is spelled like e, as in "ケルン" for "Köln".
    if (i === 3) own.push(...['ø', 'œ'].flatMap((vowel) => syllable(text, sounds(vowel), true, Math.hypot(penalty, 0.15))));
    if (i > 0) return own;
    // Japanese has none of these; loanwords mostly use the row of a.
    return [...own, ...['æ', 'ə', 'ɜ'].flatMap((vowel) => syllable(text, sounds(vowel), false, Math.hypot(penalty, 0.15)))];
  }));
}

/**
 * Consonants without a vowel after them get one that is heard. Between voiceless sounds and at the
 * end, u and i are only whispered, as in "ス" and "シ", so they stand out less than others.
 */
const WHISPERED = 0.2;
const HEARD = 0.3;
const ALONE: readonly (readonly [string, string, number])[] = [
  ['k', 'ク', WHISPERED], ['s', 'ス', WHISPERED], ['p', 'プ', WHISPERED], ['ɸ', 'フ', WHISPERED],
  ['ɕ', 'シュ', WHISPERED], ['t͡ ɕ', 'チ', WHISPERED], ['t͡ s', 'ツ', WHISPERED],
  ['t', 'ト', HEARD], ['d', 'ド', HEARD], ['ɡ', 'グ', HEARD], ['b', 'ブ', HEARD], ['v', 'ヴ', HEARD],
  ['z', 'ズ', HEARD], ['m', 'ム', HEARD], ['ɾ', 'ル', HEARD], ['d͡ ʑ', 'ジ', HEARD], ['ʑ', 'ジ', HEARD],
];
/** Doubled at the end after a short vowel, as in "カップ", "ベッド" and "キャッシュ", but not "バス". */
const DOUBLED = new Set(['k', 'p', 'ɕ', 't͡ ɕ', 't͡ s', 't', 'd', 'ɡ', 'd͡ ʑ']);

const alone = ALONE.flatMap(([sounds, text, penalty]): Grapheme[] => [
  { text, sounds, leaves: ADDED, penalty: DOUBLED.has(sounds) ? Math.hypot(penalty, 0.02) : penalty },
  ...(DOUBLED.has(sounds) ? [{ text: `ッ${text}`, sounds, after: [SHORT, SHORT_CLOSE], penalty, atEnd: true }] : []),
]);

/** Long consonants inside a word, as in "ピッツァ" and "ベッラ"; for m and n, ン stands there instead. */
const doubled = [...ROWS, ...V_ROWS].filter(([onset]) => onset && !/^[nmŋjwh]/.test(onset)).map(([onset, letters]): (typeof ROWS)[number] => {
  const twin = onset.split(' ').filter((sound) => !['j', 'w'].includes(sound)).join(' ');
  return [`${twin} ${onset}`, letters.split(' ').map((text) => (text === '-' ? text : `ッ${text}`)).join(' ')];
});

const katakana: Grapheme[] = [
  // Hungarian has ジュ for these sounds, see below.
  ...rows(ROWS).map((grapheme): Grapheme => (grapheme.text.startsWith('デュ') ? { ...grapheme, except: ['hu'] } : grapheme)),
  ...rows(doubled).map((grapheme) => ({ ...grapheme, held: true, after: [SHORT, SHORT_CLOSE, LONG, LONG_CLOSE] })),
  ...rows(V_ROWS, 0.15),
  ...rows(SI_ROWS, 0.05),
  ...Object.entries(Y_SYLLABLES).flatMap(([onset, text]) => syllable(text, `${onset} y`.trim(), true, 0.15)),
  ...alone,
  // As in "ブックス" and "キッズ".
  { text: 'ックス', sounds: 'k s', after: [SHORT, SHORT_CLOSE], penalty: 0.28, atEnd: true },
  { text: 'ップス', sounds: 'p s', after: [SHORT, SHORT_CLOSE], penalty: 0.28, atEnd: true },
  { text: 'ッズ', sounds: 'd͡ z', after: [SHORT, SHORT_CLOSE], penalty: HEARD, atEnd: true },
  { text: 'ズ', sounds: 'd z', notAfter: [SHORT, SHORT_CLOSE], leaves: ADDED, penalty: HEARD },
  // As in "プレイヤー" and "ロイヤル".
  ...syllable('イヤ', 'j ə', false, 0.13).map((grapheme) => ({ ...grapheme, after: [SHORT, SHORT_CLOSE] })),
  // "Who" is "フー", as h and f are one sound before u.
  ...syllable('フ', 'h u', true, 0.15),
  // Japanese has no ji and wu: "イースト" for "yeast", "ウッド" for "wood".
  ...syllable('イ', 'j i', true, 0.08),
  ...syllable('ウ', 'w u', true, 0.08).map((grapheme) => ({ ...grapheme, notAfter: undefined })),
  // As in "キャット" and "ギャラリー".
  ...syllable('キャ', 'k æ', false, 0.13),
  ...syllable('ギャ', 'ɡ æ', false, 0.13),

  // The "ch" of German takes on the vowel before it: "バッハ" for "Bach", "ブーフ" for "Buch"; the one of "ich" is ヒ.
  { text: 'ハ', sounds: 'x', after: [LONG], leaves: ADDED, penalty: WHISPERED },
  { text: 'ハ', sounds: 'x', after: [SHORT], leaves: ADDED, penalty: Math.hypot(WHISPERED, 0.02) },
  { text: 'ッハ', sounds: 'x', after: [SHORT], leaves: ADDED, penalty: WHISPERED, atEnd: true },
  // After o and au it is ホ: "コッホ" for "Koch", "アウホ" for "auch".
  { text: 'ウホ', sounds: 'w x', after: [SHORT], leaves: ADDED, penalty: WHISPERED },
  ...ROWS.concat(V_ROWS).flatMap(([onset, letters]): Grapheme[] => {
    const text = letters.split(' ')[4]!;
    const sounds = `${onset} o̞ x`.trim();
    return text === '-' ? [] : [
      { text: `${text}ホ`, sounds, length: 'short', leaves: ADDED, penalty: Math.hypot(WHISPERED, 0.02) },
      { text: `${text}ッホ`, sounds, length: 'short', leaves: ADDED, penalty: WHISPERED, atEnd: true },
      { text: `${text}ーホ`, sounds, length: 'long', leaves: ADDED, penalty: WHISPERED },
    ];
  }),
  { text: 'フ', sounds: 'x', after: [LONG_CLOSE, CLOSED], leaves: ADDED, penalty: WHISPERED },
  { text: 'フ', sounds: 'x', after: [SHORT_CLOSE], leaves: ADDED, penalty: Math.hypot(WHISPERED, 0.02) },
  { text: 'ッフ', sounds: 'x', after: [SHORT_CLOSE], leaves: ADDED, penalty: WHISPERED, atEnd: true },
  { text: 'ヒ', sounds: 'ç', leaves: ADDED, penalty: WHISPERED },

  { text: 'ン', sounds: 'n', notAfter: ['start', NASAL], leaves: NASAL },
  { text: 'ヌ', sounds: 'n w', after: ['start'], leaves: CLOSED, penalty: 0.15 },
  { text: 'ング', sounds: 'ŋ', leaves: ADDED, penalty: 0.25 },
  // The end of a diphthong.
  { text: 'イ', sounds: 'j', after: [SHORT, SHORT_CLOSE], leaves: CLOSED, penalty: 0.08 },
  { text: 'ウ', sounds: 'w', after: [SHORT, SHORT_CLOSE], leaves: CLOSED, penalty: 0.08 },

  // An r before no vowel is dropped, as in British English: "カー", "コンピューター", "ギア".
  { text: 'ー', sounds: 'ɹ', after: [SHORT], leaves: LONG, penalty: 0.25, only: DROPS_R },
  { text: 'ア', sounds: 'ɹ', after: [SHORT_CLOSE, LONG_CLOSE], leaves: LONG, penalty: 0.25, only: DROPS_R },
  { text: '', sounds: 'ɹ', after: [LONG], leaves: LONG, penalty: 0.25, only: DROPS_R },
];
// ン takes on the place of the consonant after it, as in "バンク" and "ランプ".
const nasals = katakana.flatMap((grapheme): Grapheme[] => {
  const first = grapheme.sounds[0]!;
  const nasal = 'kɡ'.includes(first) ? 'ŋ' : 'pbm'.includes(first) ? 'm' : null;
  return nasal && !grapheme.text.startsWith('ッ') ? [{ ...grapheme, text: `ン${grapheme.text}`, sounds: `${nasal} ${grapheme.sounds}` }] : [];
});

const graphemes = [...katakana, ...nasals];
/** Hiragana comes in the same order in Unicode; ー is used for both. */
const inHiragana = (text: string): string =>
  text.replaceAll(/[ァ-ヶ]/g, (letter) => String.fromCodePoint(letter.codePointAt(0)! - 0x60));

/** The schwa of French is written with u, as in "ルノワール": it is the vowel that is heard least. */
const schwas: readonly Grapheme[] = [...ROWS, ...V_ROWS].flatMap(([onset, letters]) => {
  const text = letters.split(' ')[2]!;
  return onset && text !== '-' ? syllable(text, `${onset} ə`, true, 0.13) : [];
});
/** With a full u, as names have it: "ブエノスアイレス" for "Buenos Aires" and "フアン" for "Juan". */
const fullU: Grapheme[] = ([['p', 'プ'], ['b', 'ブ'], ['t', 'トゥ'], ['d', 'ドゥ'], ['s', 'ス'], ['m', 'ム'], ['ɾ', 'ル'], ['ɸ', 'フ'], ['x', 'フ'], ['v', 'ヴ']] as const)
  .flatMap(([onset, u]) => rows([[`${onset} w`, `${u}ア ${u}イ - ${u}エ ${u}オ`]], onset === 'v' ? 0.15 : 0));

/** And its "oi" with o, as in "トロワ" for "trois" and "クロワッサン" for "croissant". */
const oi: readonly Grapheme[] = [...ROWS, ...V_ROWS].flatMap(([onset, letters]) => {
  const text = letters.split(' ')[4]!;
  return onset && !/[jw]$/.test(onset) && text !== '-' ? syllable(`${text}ワ`, `${onset} w a`, false, onset === 'v' ? 0.15 : 0) : [];
});

/** The Hungarian "gy", as in "マジャール" and "ナジ". */
const gy: readonly Grapheme[] = [
  ...rows([['d j', 'ジャ - ジュ ジェ ジョ']], 0.1),
  { text: 'ジ', sounds: 'ɟ', leaves: ADDED, penalty: WHISPERED },
  { text: 'ッジ', sounds: 'ɟ ɟ', after: [SHORT, SHORT_CLOSE], leaves: ADDED, penalty: WHISPERED },
];

/** As in "スマラン" for "Semarang". */
const malay: readonly Grapheme[] = [...schwas, { text: 'ン', sounds: 'ŋ', atEnd: true, penalty: 0.05 }];

const additions: ScriptPack['additions'] = { es: fullU, fr: [...schwas, ...oi], hu: gy, id: malay, it: fullU, pt: fullU };

const follows: ScriptPack['follows'] = ['e', 'i', 'ir', 'i$', 'o', 'or'];

export const kanaKatakana: ScriptPack = { lang: 'ja-Kana', follows, graphemes, distinct: true, additions };
export const kanaHiragana: ScriptPack = {
  lang: 'ja-Hira',
  follows,
  distinct: true,
  graphemes: graphemes.map((grapheme) => ({ ...grapheme, text: inHiragana(grapheme.text) })),
  additions: Object.fromEntries(Object.entries(additions).map(([language, more]) => [language, more.map((grapheme) => ({ ...grapheme, text: inHiragana(grapheme.text) }))])),
};
