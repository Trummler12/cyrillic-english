import { type Grapheme, ONSET, type Position, type ScriptPack } from '../script-pack.ts';

// Spelled as Thai spells English words, without marks for tones. A syllable has one consonant or a few, a vowel around
// them, and at most one consonant after it. More are written in loanwords, but get a mark that makes them silent.

/** Consonants that wait for their vowel. */
export const FIRST: Position = '~first';
/** A short vowel in a form that needs a consonant after it. */
export const NEEDS: Position = '~needs';
/** The same after ั, where a ว would make another vowel: ัว is "ua". */
export const NEEDS_A: Position = '~needs-a';
/** A vowel that can end the syllable or have a consonant after it. */
export const OPEN: Position = '~open';
/** After a consonant, or a vowel that takes none, such as ไ. */
export const CLOSED: Position = '~closed';
/** After a ส or ช that stands before other consonants: "สเปน". */
const HISS: Position = '~hiss';
/** Where the next syllable can begin. */
export const DONE: Position[] = ['start', OPEN, CLOSED];

const first = (text: string, sounds: string, penalty = 0): Grapheme =>
  ({ text: ONSET + text, sounds, after: /^[ptk]/.test(sounds) && !sounds.includes('͡') ? DONE : [...DONE, HISS], leaves: FIRST, notAtEnd: true, strict: true, penalty });

export const firsts: Grapheme[] = [
  ...Object.entries({
    บ: 'b', ด: 'd', ก: 'ɡ', พ: 'p', ท: 't', ค: 'k', ฟ: 'f', ซ: 's', ฮ: 'h', จ: 'd͡ ʒ', ม: 'm', น: 'n', ล: 'l', ร: 'r', ว: 'w',
  }).map(([text, sounds]) => first(text, sounds)),
  // The j of a diphthong stays with its vowel: "โอไฮโอ". Other languages have few of them.
  { ...first('ย', 'j'), only: ['en', 'de'], unusual: 2 }, { ...first('ย', 'j'), except: ['en', 'de'] },
  first('ช', 't͡ ʃ'), first('ช', 'ʃ', 0.15), first('ช', 'ʒ', 0.25),
  first('ว', 'v', 0.15), first('ซ', 'z', 0.15), first('ธ', 'θ', 0.25), first('ด', 'ð', 0.25), first('ซ', 't͡ s', 0.2), first('ค', 'x', 0.2),
  // Two consonants that are read together.
  ...Object.entries({
    บร: 'b r', บล: 'b l', พร: 'p r', พล: 'p l', ดร: 'd r', ทร: 't r', กร: 'ɡ r', กล: 'ɡ l', กว: 'ɡ w', คร: 'k r', คล: 'k l', คว: 'k w', ฟร: 'f r', ฟล: 'f l',
  }).map(([text, sounds]) => first(text, sounds)),
  first('ธร', 'θ r', 0.25), first('คว', 'k v', 0.15), first('ทว', 't w'),
  // As in "ฟอร์ซไฮม์" for "Pforzheim", and for German "zwei".
  first('ฟ', 'p f', 0.25), first('ซว', 't͡ s v', 0.25),
  // English has no breath after p, t and k there, nor has Thai in ป, ต and ก.
  ...Object.entries({ ป: 'p', ต: 't', ก: 'k', ปร: 'p r', ปล: 'p l', ตร: 't r', กร: 'k r', กล: 'k l', กว: 'k w' })
    .map(([text, sounds]): Grapheme => ({ ...first(text, sounds), after: [HISS] })),
  // As in "สเปน": the vowel stands before the ป, and a short a is heard after the ส.
  ...([['ส', 's', 0.15], ['ช', 'ʃ', 0.2]] as const).map(([text, sounds, penalty]): Grapheme => ({ text, sounds, after: DONE, leaves: HISS, notAtEnd: true, penalty })),
];

/** A vowel after a first consonant and by itself, where อ holds its place. */
export const vowel = (text: string, sounds: string, leaves: Position = OPEN, limits: Partial<Grapheme> = {}): Grapheme[] => [
  { text, sounds, after: [FIRST], leaves, full: true, strict: true, ...limits },
  // A syllable rather begins with a consonant, if there is one: "มายองเนส".
  { text: `${ONSET}อ${text}`, sounds, after: DONE, leaves, full: true, strict: true, unusual: 1, ...limits },
];
/** Forms with and without a consonant after them. */
const short = (closed: string, open: string, sounds: string, penalty = 0): Grapheme[] => [
  ...vowel(closed, sounds, closed === 'ั' ? NEEDS_A : NEEDS, { length: 'short', notAtEnd: true, penalty }), ...vowel(open, sounds, CLOSED, { length: 'short', penalty }),
];
const glide: Partial<Grapheme> = { full: false };

/** British has no r there, and would take the letter for another consonant. */
const WITH_R: Partial<Grapheme> = { penalty: 0.2, except: ['en-gb'] };

const vowels: Grapheme[] = [
  ...short('ั', 'ะ', 'a'), ...vowel('าร์', 'a r', OPEN, { except: ['en'], penalty: 0.2 }), ...vowel('อร์', 'ɔ r', OPEN, { except: ['en'], penalty: 0.2 }), ...vowel('า', 'a', OPEN, { length: 'long' }),
  // A word that begins with a schwa: "อะเบาต์".
  { text: `${ONSET}อะ`, sounds: 'ə', after: ['start'], leaves: CLOSED, full: true, strict: true, length: 'short' },
  // As in "คลับ" for "club".
  ...short('ั', 'ะ', 'ʌ', 0.15),
  ...short('ึ', 'ือ', 'ɯ'),
  ...vowel('ิ', 'ɪ'), ...vowel('ี', 'i'), ...vowel('ุ', 'ʊ'), ...vowel('ู', 'u'),
  ...short('เ็', 'เ', 'ɛ'), ...vowel('เ', 'ɛ', OPEN, { length: 'long' }), ...vowel('เ', 'e'), ...vowel('เ', 'e j', OPEN, { ...glide, only: ['en'] }),
  // As in "แฟน" and "แท็กซี่".
  ...vowel('แ', 'æ'),
  ...vowel('โ', 'o'), ...vowel('โ', 'o w', OPEN, { ...glide, only: ['en', 'pt'] }), ...vowel('โ', 'ɞ w', OPEN, { ...glide, penalty: 0.1 }),
  ...short('็อ', 'อ', 'ɔ'), ...vowel('อ', 'ɔ', OPEN, { length: 'long' }),
  // As in "ฟลอริดา". British has the same sound for "-er".
  ...vowel('า', 'ə', OPEN, { only: ['en-us'], atEnd: true, penalty: 0.08 }).slice(0, 1),
  // ิ and อ together with เ, as in "เบิร์ด" and "เทอม".
  ...short('เิ', 'เอ', 'ɤ'), ...vowel('เิ', 'ɤ', NEEDS, { length: 'long', notAtEnd: true }), ...vowel('เอ', 'ɤ', CLOSED, { length: 'long' }),
  ...vowel('เิ', 'ø', NEEDS, { notAtEnd: true, penalty: 0.2 }), ...vowel('เอ', 'ø', CLOSED, { penalty: 0.2 }),
  ...vowel('ึ', 'y', NEEDS, { notAtEnd: true, penalty: 0.2 }), ...vowel('ือ', 'y', CLOSED, { penalty: 0.2 }),
  ...vowel('ไ', 'a j', CLOSED, glide), ...vowel('เา', 'a w', CLOSED, glide), ...vowel('อย', 'ɔ j', CLOSED, glide),
  // As in "อินเดีย", "ทัวร์" and "มิวสิก".
  ...vowel('เีย', 'i ə', OPEN, { penalty: 0.1 }), ...vowel('ัว', 'u ə', CLOSED),
  { text: 'ิว', sounds: 'j u', after: [FIRST], leaves: CLOSED, strict: true, penalty: 0.05 },
  // The r is written but silent: "การ์ด", "ฟอร์ม", "เบียร์", "ชัวร์", "แคร์".
  ...vowel('าร์', 'ɑ ɹ', OPEN, WITH_R), ...vowel('อร์', 'ɔ ɹ', OPEN, WITH_R),
  ...vowel('เิร์', 'ɜ ɹ', NEEDS, { ...WITH_R, notAtEnd: true }), ...vowel('เอร์', 'ɜ ɹ', CLOSED, WITH_R), ...vowel('เอร์', 'ə ɹ', CLOSED, WITH_R),
  ...['i ɹ', 'ɪ ɹ'].flatMap((sounds) => vowel('เียร์', sounds, OPEN, WITH_R)).map((one) => (one.after!.includes(FIRST) ? one : { ...one, after: ['start'] as Position[] })), ...['u ɹ', 'ʊ ɹ'].flatMap((sounds) => vowel('ัวร์', sounds, CLOSED, WITH_R)), ...vowel('แร์', 'ɛ ɹ', OPEN, WITH_R),
  // As in "แวมไพร์" for "vampire".
  ...vowel('ไร์', 'a j ɹ', CLOSED, { ...WITH_R, ...glide }),
  // It is heard before another vowel, as in "เวอร์รี" for "worry".
  { text: `เอร์${ONSET}ร`, sounds: 'ɜ ɹ', after: [FIRST], leaves: FIRST, full: true, strict: true, notAtEnd: true, ...WITH_R },
  // German has one in other places, as in "ฮัมบวร์ค" for "Hamburg".
];

const LASTS: readonly (readonly [string, string, number])[] = [
  ['ม', 'm', 0], ['น', 'n', 0], ['ง', 'ŋ', 0], ['ป', 'p', 0], ['ต', 't', 0], ['ก', 'k', 0], ['ย', 'j', 0], ['ว', 'w', 0],
  // Only a stop or a nasal can be heard there, but the letters tell which sound is meant: "บัส", "บอล", "กอล์ฟ".
  ['บ', 'b', 0.1], ['ด', 'd', 0.1], ['ก', 'ɡ', 0.1], ['ฟ', 'f', 0.25], ['ฟ', 'v', 0.3], ['ส', 's', 0.25], ['ซ', 'z', 0.3], ['ธ', 'θ', 0.25], ['ด', 'ð', 0.3],
  ['ช', 't͡ ʃ', 0.25], ['ช', 'ʃ', 0.25], ['จ', 'd͡ ʒ', 0.25], ['ช', 'ʒ', 0.3], ['ล', 'l', 0.2], ['ค', 'x', 0.25], ['ซ', 't͡ s', 0.25],
];
export const lasts: Grapheme[] = [...['r', 'ɾ'].flatMap((sounds) => ([[OPEN, 0.25], [CLOSED, 0.34]] as const).map(([after, penalty]): Grapheme => ({ text: 'ร์', sounds, after: [after], leaves: CLOSED, except: ['en-gb'], penalty }))), ...LASTS.flatMap(([text, sounds, penalty]): Grapheme[] => [
  { text, sounds, after: text === 'ว' ? [NEEDS, OPEN] : [NEEDS, NEEDS_A, OPEN], leaves: CLOSED, strict: true, penalty },
  // "ไทม์", "แบงก์". Those who know the word may still say them.
  { text: `${text}์`, sounds, after: [CLOSED], leaves: CLOSED, strict: true, penalty: 0.34 },
])];

export const thaiStandard: ScriptPack = {
  lang: 'th',
  follows: ['a', 'e', 'i', 'ir', 'i$', 'o', 'or'],
  doubled: 'none',
  graphemes: [...firsts, ...vowels, ...lasts],
  leading: 'เแโไ',
  distinct: true,
  example: 'กขค',
};
