import { ALL_LETTERS, ENGLISH_TH, type Grapheme, MALAY_W, POLISH_L, type Position, type ScriptPack, SPANISH_Z } from '../script-pack.ts';

/** After й, where no vowel follows but a foreign ы, as я, ё, ю and е are there for that. */
const AFTER_J: Position = '~after-j';
/** After ў, which only stands between a vowel and a consonant or at the end: "Аўстрыя". */
const AFTER_SHORT: Position = '~after-short';
/** After an ў that is spoken as an f, where neither a vowel nor a j follows. */
const AFTER_F: Position = '~after-f';
/** After і and ы, the j of a following я, е or ё is heard anyway: "Вікторыя", "дыета", "радыё". */
const AFTER_I: Position = '~after-i';
/** Consonants that become soft, but never take ь: "камп’ютар". */
const LIPS: Position = '~lips';
/** An р is hard even where the source has a soft one: "рэчка", "рад". */
const AFTER_R: Position = '~after-r';
/** No apostrophe follows a ц, but "цы": "Венецыя". */
const AFTER_TS: Position = '~after-ts';
const APART: Position[] = ['start', 'vowel', AFTER_I];
// Consonants that are hard or soft depending on the next letter.
const PAIRED: Position[] = ['consonant', LIPS];
// These have no soft side, so that и, е and я never follow: "тыгр", "тэст", "рытм".
const HARD: Position[] = ['hard', AFTER_R, AFTER_TS];

/** A consonant that is soft in the source as well: with the vowel after it, or with ь. */
const soft = (letters: string, alone: string, beforeVowel = [alone]): Grapheme[] => [{ text: `${letters}ь`, sounds: alone, leaves: 'soft' }, ...beforeVowel.flatMap((sounds): Grapheme[] => [
  ...Object.entries({ i: 'і', ɛ: 'е', e: 'е', ɔ: 'ё', o: 'ё', ø: 'ё', u: 'ю', y: 'ю', a: 'я' }).map(([vowel, letter]): Grapheme => ({ text: letters + letter, sounds: `${sounds} ${vowel}`, leaves: letter === 'і' ? AFTER_I : 'vowel' })),
  { text: `${letters}я`, sounds: `${sounds} ə`, unstressed: true },
])];

/** Languages in which a v becomes an f before a voiceless consonant and at the end. */
const DEVOICING = ['ru', 'pl', 'cs', 'bg', 'mk'] as const;

const graphemes: Grapheme[] = [
  ...Object.entries({ с: 's', з: 'z', н: 'n', л: 'l' }).map(([text, sounds]): Grapheme => ({ text, sounds })),
  ...Object.entries({ п: 'p', б: 'b', к: 'k', г: 'ɡ', х: 'x', м: 'm' }).map(([text, sounds]): Grapheme => ({ text, sounds, leaves: LIPS })),
  { text: 'ф', sounds: 'f', except: DEVOICING, leaves: LIPS },
  // Between a vowel and a consonant or the end, a v is an ў, as in "актыў".
  { text: 'в', sounds: 'v', after: ['start', 'vowel', AFTER_I], notAtEnd: true, leaves: LIPS, penalty: 0.02 },
  { text: 'в', sounds: 'v', after: ['consonant', LIPS, ...HARD, 'soft', AFTER_J], leaves: LIPS },
  ...Object.entries({ т: 't', д: 'd', ш: 'ʂ', ж: 'ʐ', ч: 't͡ ʂ', дж: 'd͡ ʐ', дз: 'd͡ z' }).map(([text, sounds]): Grapheme => ({ text, sounds, leaves: 'hard' })),
  { text: 'ц', sounds: 't͡ s', leaves: AFTER_TS },
  { text: 'р', sounds: 'r', leaves: AFTER_R },
  ...ENGLISH_TH.map((one): Grapheme => ({ ...one, leaves: 'hard' })),
  // "Хартфард" and "Х’юстан" are the usual way for English names, "Гамбург" and "Прага" for others.
  { text: 'х', sounds: 'h', leaves: LIPS, penalty: 0.05 },
  { text: 'г', sounds: 'h', only: ['de', 'uk', 'cs', 'sk'], leaves: LIPS },
  // Soft consonants before no vowel, as in the Spanish "Севілья" or the Hungarian "Надзь".
  ...Object.entries({ нь: 'ɲ', ль: 'ʎ' }).map(([text, sounds]): Grapheme => ({ text, sounds, leaves: 'soft' })),
  // A soft t and d are always spoken like a soft ts and dz, and written so: "Пуцін", "Уладзімір", "Дзьёрдзь".
  ...soft('ц', 'c', ['c', 't ʲ', 't ʝ']), ...soft('дз', 'ɟ', ['ɟ', 'd ʲ', 'd ʝ']),
  // The one before them is soft as well, but stays without ь; and a d stays hard before n: "Дняпро".
  ...soft('нц', 'ɲ c', ['ɲ c', 'ɲ t ʲ']), ...soft('ндз', 'ɲ ɟ', ['ɲ ɟ', 'ɲ d ʲ']), { text: 'дн', sounds: 'ɟ n' },
  { text: 'й', sounds: 'j', after: APART, leaves: AFTER_J },
  // There is no ŋ by itself, but in "банк" and "мітынг".
  { text: 'нк', sounds: 'ŋ k', leaves: LIPS, penalty: 0.1 },
  { text: 'нг', sounds: 'ŋ ɡ', leaves: LIPS, penalty: 0.1 },
  { text: 'нг', sounds: 'ŋ', leaves: LIPS, penalty: 0.2 },

  // As in "Уільям", "Твітэр" and "шоу".
  { text: 'у', sounds: 'w', after: ['start', ...PAIRED, ...HARD, 'soft'], leaves: 'vowel' },
  { text: 'в', sounds: 'w', after: [...PAIRED, ...HARD, 'soft'], notAtEnd: true, leaves: LIPS, penalty: 0.05 },
  // As in "Павел", but "Оўвер".
  { text: 'в', sounds: 'w', after: ['vowel', AFTER_I, AFTER_J], notAtEnd: true, leaves: LIPS, penalty: 0.15 },
  // As in "Вуд".
  { text: 'ву', sounds: 'w u', except: ['pl'] },
  { text: 'ў', sounds: 'w', after: ['vowel', AFTER_I], leaves: AFTER_SHORT },
  { text: 'ў', sounds: 'v', after: ['vowel', AFTER_I], leaves: AFTER_SHORT },

  { text: 'а', sounds: 'a', notAfter: [AFTER_SHORT, AFTER_F, AFTER_I, AFTER_J] },
  // Without the stress, an о is always written as it is spoken: "Лондан".
  ...['ə', 'ɔ', 'o', 'ɐ'].map((sounds): Grapheme => ({ text: 'а', sounds, unstressed: true, notAfter: [AFTER_SHORT, AFTER_F, AFTER_I, AFTER_J], except: sounds === 'ə' ? ['fr', 'id', 'ro'] : undefined })),
  { text: 'о', sounds: 'ɔ', notAfter: [AFTER_SHORT, AFTER_F, AFTER_I, AFTER_J] },
  { text: 'у', sounds: 'u', notAfter: [AFTER_SHORT, AFTER_F, AFTER_J] },
  ...['ɛ', 'e'].map((sounds): Grapheme => ({ text: 'э', sounds, after: ['start', 'vowel', ...HARD] })),
  ...Object.entries({ a: 'я', ə: 'я', ɐ: 'я', ɔ: 'ё', o: 'ё', ɛ: 'е', e: 'е' }).map(([sounds, text]): Grapheme => ({ text, sounds, after: [AFTER_I], penalty: 0.02 })),
  { text: 'э', sounds: 'ɜ', after: ['start', ...HARD], penalty: 0.2 },
  // Loanwords have an е after the others, as in "Берлін" and "газета".
  ...['ɛ', 'e'].map((sounds): Grapheme => ({ text: 'е', sounds, after: PAIRED, penalty: 0.05 })),
  // Names keep the hard consonant before an æ, as in "Сэм" and "Кэмпбел".
  { text: 'э', sounds: 'æ', after: PAIRED, penalty: 0.05 },
  { text: 'е', sounds: 'ɜ', after: PAIRED, penalty: 0.2 },
  { text: 'ы', sounds: 'ɨ', after: [...PAIRED, ...HARD], leaves: AFTER_I },
  { text: 'ы', sounds: 'i', after: HARD, penalty: 0.05, leaves: AFTER_I },
  { text: 'ы', sounds: 'ɯ', after: [...APART, AFTER_J, ...PAIRED, ...HARD], leaves: AFTER_I },
  { text: 'і', sounds: 'i', after: APART, full: true, leaves: AFTER_I },
  { text: 'і', sounds: 'i', after: ['soft'], leaves: AFTER_I },
  // As in "Украіна".
  { text: 'і', sounds: 'j i', after: ['vowel', AFTER_I], leaves: AFTER_I },

  // These soften the consonant before them.
  { text: 'і', sounds: 'i', after: PAIRED, softens: true, leaves: AFTER_I },
  { text: 'е', sounds: 'ɛ', after: PAIRED, softens: true },
  { text: 'ё', sounds: 'ɔ', after: PAIRED, softens: true },
  { text: 'ю', sounds: 'u', after: PAIRED, softens: true },
  { text: 'я', sounds: 'a', after: PAIRED, softens: true },
  // As in "Мюнхен" and "Цюрых".
  { text: 'ю', sounds: 'u̟', after: PAIRED, softens: true },
  { text: 'ю', sounds: 'y', after: [...PAIRED, 'soft'], penalty: 0.15 },
  { text: 'у', sounds: 'y', after: HARD, penalty: 0.2 },
  { text: 'ю', sounds: 'y', after: APART, penalty: 0.25 },
  // As in "Кёльн".
  { text: 'ё', sounds: 'ø', after: PAIRED, penalty: 0.1 },
  { text: 'э', sounds: 'ø', after: [...APART, ...HARD], penalty: 0.2 },
  // The weak e of German endings, as in "Мерседэс" and "Поршэ".
  { text: 'е', sounds: 'ɘ', after: PAIRED, unstressed: true, penalty: 0.15 },
  { text: 'э', sounds: 'ɘ', after: [...APART, ...HARD], unstressed: true, penalty: 0.15 },
  ...Object.entries({ 'ʲ ɛ': 'е', 'ʲ e': 'е', 'ʲ o': 'ё', 'ʲ ɔ': 'ё' }).map(([sounds, text]): Grapheme => ({ text, sounds, after: PAIRED })),

  ...Object.entries({ 'ʲ ɛ': 'э', 'ʲ e': 'э', 'ʲ o': 'о', 'ʲ ɔ': 'о', 'ʲ u': 'у', 'ʲ a': 'а', 'ʲ ə': 'а' }).map(([sounds, text]): Grapheme => ({ text, sounds, after: [AFTER_R] })),

  // At a word start and after a vowel these letters begin with j. After a consonant, ь or an apostrophe tells so.
  ...([['е', 'j ɛ'], ['е', 'j e'], ['ё', 'j ɔ'], ['ю', 'j u'], ['ю', 'j y'], ['ё', 'j ø'], ['я', 'j a'], ['я', 'j ə'], ['я', 'j ɔ'], ['я', 'j o'], ['я', 'j ɐ']] as const).flatMap(([text, sounds]): Grapheme[] => {
    // As in "Мая": the а for an o without the stress as well.
    const unstressed = text === 'я' && sounds !== 'j a';
    return [
      { text, sounds, after: APART, unstressed },
      { text: `ь${text}`, sounds, after: ['consonant'], unstressed },
      { text: `’${text}`, sounds, after: [LIPS, 'hard', AFTER_R, AFTER_SHORT], unstressed },
      { text: `ы${text}`, sounds, after: [AFTER_TS], unstressed },
    ];
  }),
];

/** Where a weak vowel is an е in other scripts as well. */
const WEAK_E: Grapheme[] = [{ text: 'э', sounds: 'ə', after: [...APART, ...HARD], penalty: 0.1 }, { text: 'е', sounds: 'ə', after: PAIRED, penalty: 0.1 }];

/** Such an f is an ў as well: "Дастаеўскі", "Кракаў". Few words have an f of their own there, such as "граф". */
const DEVOICED: Grapheme[] = [
  { text: 'ф', sounds: 'f', after: ['vowel', AFTER_I], leaves: LIPS, penalty: 0.02 }, { text: 'ф', sounds: 'f', after: ['start', ...PAIRED, ...HARD, 'soft', AFTER_J, AFTER_SHORT], leaves: LIPS },
  { text: 'ў', sounds: 'f', after: ['vowel', AFTER_I], leaves: AFTER_F, penalty: 0.01 },
  // A v stays one before these, so that an f is one of its own: "Афрыка".
  ...Object.entries({ р: 'r', л: 'l', н: 'n', м: 'm' }).map(([text, sounds]): Grapheme => ({ text: `ф${text}`, sounds: `f ${sounds}`, leaves: text === 'р' ? AFTER_R : text === 'м' ? LIPS : 'consonant' })),
];
/** In Slavic languages, a soft n and l only change the vowel letter after them: "Негаш", "Любляна". Others keep ь, as in "Севілья". */
const SLAVIC_SOFT: Grapheme[] = [...soft('н', 'ɲ', ['ɲ', 'n ʝ']), ...soft('л', 'ʎ', ['ʎ', 'l ʝ'])];

export const cyrillicBelarusian: ScriptPack = {
  lang: 'be-Cyrl',
  follows: ALL_LETTERS,
  // Between letters such as ў, ф and в, the place in a word decides, and an ё only stands for a stressed vowel.
  favoured: 'ц',
  // "Cz" and "ć" are closer to each other than a ц is worth: "część" would begin with one as well.
  distinctFor: ['pl'],
  additions: {
    ...SPANISH_Z,
    // As in "Семаранг", "Рэно" and "Бэсеску".
    id: [...MALAY_W, ...WEAK_E], fr: WEAK_E, ro: WEAK_E,
    // As in "Тырнава".
    bg: [...DEVOICED, { text: 'ы', sounds: 'ɤ', after: [...APART, ...PAIRED, ...HARD] }],
    // As in "Цеханоўскі", "Дзевулька" and "Сянкевіч".
    hr: SLAVIC_SOFT, cs: [...DEVOICED, ...SLAVIC_SOFT], sk: SLAVIC_SOFT, sr: SLAVIC_SOFT, mk: [...DEVOICED, ...SLAVIC_SOFT],
    pl: [...DEVOICED, ...SLAVIC_SOFT, ...POLISH_L, ...soft('ц', 't͡ ɕ'), ...soft('дз', 'd͡ ʑ'), ...soft('с', 'ɕ'), ...soft('з', 'ʑ'),
      // Without ь before another soft one: "Асвенцім", "Касцюшка".
      ...soft('сц', 'ɕ t͡ ɕ'), ...soft('нц', 'ɲ t͡ ɕ'), { text: 'сн', sounds: 'ɕ n' }, { text: 'сл', sounds: 'ɕ l' },
      ...['ф f', 'в v', 'м m', 'п p'].map((one): Grapheme => ({ text: `с${one[0]!}`, sounds: `ɕ ${one[2]!}`, leaves: LIPS })),
      // A j there only tells that the consonant is soft: "Бельска".
      ...['е ɛ', 'е e', 'ё ɔ', 'ё o', 'ю u', 'я a'].map((one): Grapheme => ({ text: one[0]!, sounds: `j ${one[2]!}`, after: [LIPS] }))],
    // As in "Ювяскюля".
    fi: [{ text: 'я', sounds: 'æ', after: PAIRED, penalty: 0.04 }, { text: 'я', sounds: 'j æ', after: APART, penalty: 0.04 }],
    // A ц is never soft, as in "вуліца".
    uk: Object.entries({ а: 'a', у: 'u', э: 'ɛ', о: 'ɔ' }).map(([text, sounds]): Grapheme => ({ text, sounds: `j ${sounds}`, after: [AFTER_TS] })),
    // As in "Шчэдрын".
    ru: [...DEVOICED, { text: 'шч', sounds: 'ɕ', leaves: 'hard' }],
  },
  graphemes,
};
