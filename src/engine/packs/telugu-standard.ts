import type { Grapheme, Position, ScriptPack } from '../script-pack.ts';
import { AFTER_I, AFTER_W, ANY_BARE, APART, BARE, BARE_STOP, BARE_T, consonant, VOWEL, vowel } from './abugida.ts';

// Spelled as Telugu spells English words: "కంప్యూటర్", "బ్యాంక్", "హౌస్". Unlike Hindi, it marks a consonant without a
// vowel at the end of a word too, and has short and long letters for e and o.

/** After య for a j, only a sign for a vowel can follow. */
const GLIDE: Position = '~glide';
const NO_VOWEL = '్';
/** Keeps two letters side by side instead of one below the other, where two parts of a word meet: "ఫుట్‌బాల్". */
const APART_MARK = `${NO_VOWEL}\u200c`;
/** After బ and న, which stay apart from the next letter in "వెబ్‌సైట్" and "ఆన్‌లైన్". */
const BARE_B: Position = '~bare-b';
const BARE_N: Position = '~bare-n';
/** After ర and ల that are joined to the letter before, where the a of "bank" is only ా: "బ్లాక్", "ప్లాన్". */
const BARE_JOINED: Position = '~bare-joined';
const join = consonant(NO_VOWEL);
const leaves = (text: string): Position => ('టడ'.includes(text) ? BARE_T : 'బకగసషచజథదఫఖ'.includes(text) ? BARE_STOP : BARE);
const unjoined = (text: string): Position[] => ('బహమగఫ'.includes(text) ? [BARE_STOP, BARE_T] : text === 'ల' ? [BARE_T, BARE_N] : 'వన'.includes(text) ? [BARE_T] : text === 'స' ? [BARE_B] : []);

/** A consonant within a word, and with the mark for no vowel at its end. */
const letter = (text: string, sounds: string, penalty = 0): Grapheme[] => join(text, sounds, { leaves: leaves(text), penalty }, unjoined(text))
  .map((one) => (one.text === text && one.after?.some((position) => [...ANY_BARE, BARE_B, BARE_N].includes(position)) ? { ...one, text: APART_MARK + text } : one))
  .flatMap((one) => [{ ...one, notAtEnd: true }, { ...one, text: one.text + NO_VOWEL, atEnd: true }]);
const nasal = (text: string, sounds: string): Grapheme[] => [
  { text: `ం${text}`, sounds, after: [VOWEL, AFTER_I, AFTER_W], leaves: leaves(text), notAtEnd: true },
  { text: `ం${text}${NO_VOWEL}`, sounds, after: [VOWEL, AFTER_I, AFTER_W], leaves: BARE, atEnd: true },
];

const FULL = { full: true };
const NOT_I = { ...FULL, notAfter: [AFTER_I] };
const graphemes: Grapheme[] = [
  ...Object.entries({
    ప: 'p', బ: 'b', ట: 't', డ: 'd', క: 'k', గ: 'ɡ', ఫ: 'f', స: 's', ష: 'ʃ', ఖ: 'x', హ: 'h', చ: 't͡ ʃ', జ: 'd͡ ʒ', మ: 'm', న: 'n', ల: 'l', ర: 'r', వ: 'v',
  }).flatMap(([text, sounds]) => letter(text, sounds)),
  ...letter('వ', 'w').filter(({ atEnd }) => !atEnd), ...letter('య', 'j').filter(({ atEnd }) => !atEnd).flatMap((one): Grapheme[] => {
    const glide = { ...one, leaves: GLIDE };
    // Languages other than English have an i there: "మిలియన్".
    return one.text.startsWith(NO_VOWEL) ? [{ ...glide, only: ['en'] }, { ...glide, except: ['en'], penalty: 0.1 }, { ...glide, sounds: 'ʝ' }] : [glide];
  }),
  // There is no z, zh or th: "మ్యూజిక్", "టెలివిజన్", "థ్యాంక్స్".
  ...letter('జ', 'z', 0.2), ...letter('జ', 'ʒ', 0.2), ...letter('థ', 'θ', 0.2), ...letter('ద', 'ð', 0.2),
  // A round sign stands for a nasal before a consonant made in the same place: "లండన్", "కింగ్", but "సైన్స్".
  ...Object.entries({ ట: 't', డ: 'd', చ: 't͡ ʃ', జ: 'd͡ ʒ' }).flatMap(([text, sounds]) => nasal(text, `n ${sounds}`)),
  ...Object.entries({ ప: 'p', బ: 'b' }).flatMap(([text, sounds]) => nasal(text, `m ${sounds}`)),
  // The same sign stands for the end of a vowel through the nose.
  { text: 'ం', sounds: 'ɴ', after: [VOWEL, AFTER_I, AFTER_W], leaves: VOWEL },
  ...nasal('క', 'ŋ k'), ...nasal('గ', 'ŋ ɡ'), ...nasal('గ', 'ŋ').map((one) => ({ ...one, penalty: 0.1 })),

  // Each consonant is read with this vowel by itself: "బటన్", "కప్".
  { text: '', sounds: 'ə', ...FULL, after: ANY_BARE, leaves: VOWEL, notAtEnd: true }, { text: 'అ', sounds: 'ə', ...FULL, after: ['start'], leaves: VOWEL, notAtEnd: true },
  { text: 'అ', sounds: 'ə', ...FULL, after: [VOWEL], leaves: VOWEL, notAtEnd: true, penalty: 0.1 }, { text: 'అ', sounds: 'ə', after: ['start'], atEnd: true, leaves: VOWEL },
  ...vowel('ఆ', 'ా', 'ə', { ...NOT_I, atEnd: true, penalty: 0.19 }), ...vowel('ఆ', 'ా', 'a', NOT_I),
  // As in "ఆఫీస్" and "ఫుట్‌బాల్".
  ...vowel('ఆ', 'ా', 'ɔ', { ...NOT_I, penalty: 0.12 }),
  ...vowel('ఇ', 'ి', 'ɪ', { ...FULL, notAtEnd: true, leaves: AFTER_I }), ...vowel('ఈ', 'ీ', 'i', { ...FULL, leaves: AFTER_I }),
  ...vowel('ఉ', 'ు', 'ʊ', { ...FULL, notAtEnd: true }), ...vowel('ఊ', 'ూ', 'u', FULL),
  // The long letter is for the e of languages that have an ɛ besides. An only e is as short as it sounds: "పెడ్రో".
  ...['ɛ', 'E'].flatMap((sounds) => vowel('ఎ', 'ె', sounds, { ...NOT_I, length: 'short', notAtEnd: true })), ...vowel('ఏ', 'ే', 'ɛ', { ...NOT_I, penalty: 0.01 }), ...vowel('ఏ', 'ే', 'e', NOT_I), ...vowel('ఏ', 'ే', 'e j', { only: ['en'], notAfter: [AFTER_I] }),
  ...vowel('ఓ', 'ో', 'o', NOT_I), ...vowel('ఓ', 'ో', 'o w', { only: ['en', 'pt'], notAfter: [AFTER_I] }),
  // As in "బ్యాంక్" and "యాప్".
  { text: 'యా', sounds: 'æ', ...FULL, after: ['start', VOWEL], leaves: VOWEL, penalty: 0.05 }, { text: '్యా', sounds: 'æ', ...FULL, after: ANY_BARE, leaves: VOWEL, penalty: 0.05 }, { text: 'ా', sounds: 'æ', ...FULL, after: [BARE_JOINED], leaves: VOWEL, penalty: 0.05 },
  // Diphthongs with a letter of their own: "టైమ్", "హౌస్"; and "బాయ్", "పాయింట్".
  // Another weak vowel after ai needs no letter: "సైన్స్", "ఫైర్", "ట్రైంగ్".
  ...vowel('ఐ', 'ై', 'a j', { unusual: 1 }), ...vowel('ఐ', 'ై', 'a j ɪ', { notAtEnd: true }), ...vowel('ఐ', 'ై', 'a j ə', { notAtEnd: true }), ...vowel('ఔ', 'ౌ', 'a w', { leaves: AFTER_W }),
  ...vowel('ఆయ్', 'ాయ్', 'ɔ j', { atEnd: true, penalty: 0.12 }), { text: 'యి', sounds: 'j', after: [VOWEL], leaves: VOWEL, notAtEnd: true, penalty: 0.05 },
  { text: 'య్', sounds: 'j', after: [VOWEL], leaves: BARE, atEnd: true }, { text: 'ఉ', sounds: 'w', after: [VOWEL], leaves: AFTER_W },

  // A య leads from an i to the next vowel, as in "ఇండియా", "ఇండియన్" and "రేడియో"; in German also after a consonant: "మిలియన్".
  ...['i', 'ɪ'].flatMap((i) => [
    ...vowel('ఇయా', 'ియా', `${i} ə`, { ...FULL, atEnd: true, penalty: 0.2 }), ...vowel('ఇయ', 'ియ', `${i} ə`, { ...FULL, notAtEnd: true }), ...vowel('ఇయా', 'ియా', `${i} a`, FULL),
    ...vowel('ఇయా', 'ియా', `${i} æ`, { ...FULL, penalty: 0.05 }), ...vowel('ఇయా', 'ియా', `${i} ɔ`, { ...FULL, penalty: 0.12 }),
    ...vowel('ఇయె', 'ియె', `${i} ɛ`, { ...FULL, length: 'short', notAtEnd: true }), ...vowel('ఇయే', 'ియే', `${i} e`, FULL), ...vowel('ఇయే', 'ియే', `${i} e j`),
    ...vowel('ఇయో', 'ియో', `${i} o`, FULL), ...vowel('ఇయో', 'ియో', `${i} o w`),
  ]),
  ...([['ియో', 'j o'], ['ియా', 'j a']] as const).map(([text, sounds]): Grapheme => (
    { text, sounds, after: ANY_BARE, leaves: VOWEL, except: ['en'], strict: true, full: true, unusual: 1 })),
  { text: 'ియే', sounds: 'j ɘ', ...FULL, after: ANY_BARE, leaves: VOWEL, except: ['en'], atEnd: true, penalty: 0.1 },
  { text: 'ియె', sounds: 'j ɘ', ...FULL, after: ANY_BARE, leaves: VOWEL, except: ['en'], notAtEnd: true, penalty: 0.1 },

  // For ü and ö, as in "మ్యూనిక్" and "గోథే".
  ...['y', 'j y'].flatMap((sounds) => [
    { text: 'యూ', sounds, ...FULL, after: APART, leaves: VOWEL, penalty: 0.1 }, { text: '్యూ', sounds, ...FULL, after: ANY_BARE, leaves: VOWEL, penalty: 0.1 },
  ]),
  ...vowel('ఓ', 'ో', 'ø', { ...FULL, penalty: 0.25 }),
  ...vowel('ఎ', 'ె', 'ɘ', { ...FULL, except: ['en'], notAtEnd: true, penalty: 0.1 }), ...vowel('ఏ', 'ే', 'ɘ', { ...FULL, except: ['en'], atEnd: true, penalty: 0.1 }),
];

/** After another vowel, i and e begin with a య, as in "బోయింగ్" and "డ్రాయింగ్". */
const WITH_Y: Readonly<Record<string, string>> = { ఇ: 'యి', ఎ: 'యె', ఏ: 'యే' };
const afterVowel = (one: Grapheme): Grapheme[] => (WITH_Y[one.text] && one.after === APART
  ? [{ ...one, after: ['start'] }, { ...one, text: WITH_Y[one.text]!, after: [VOWEL, AFTER_I] }] : [one]);

export const teluguStandard: ScriptPack = {
  lang: 'te',
  follows: ['e', 'i', 'ir', 'i$'],
  doubled: 'single',
  graphemes: graphemes.flatMap(afterVowel).map((one) => {
    const { text, after = [], atEnd } = one;
    const apart = text.startsWith(APART_MARK);
    return {
      ...one,
      leaves: text.endsWith('బ') ? BARE_B : text.endsWith('న') ? BARE_N : !apart && /^్[రల]$/.test(text) ? BARE_JOINED : one.leaves!,
      after: [...new Set([
        // At the end of a word they are joined too, as in "జాబ్స్".
        ...after.filter((position) => !(atEnd && apart && position === BARE_B)),
        ...(after.includes(BARE_STOP) && (atEnd || !text.startsWith(`${NO_VOWEL}స`)) ? [BARE_B] : []),
        ...(after.includes(BARE) && !text.startsWith(`${NO_VOWEL}ల`) ? [BARE_N] : []),
        ...(after.includes(BARE) && text !== '్యా' ? [BARE_JOINED] : []),
        ...(after === ANY_BARE && !text.startsWith(NO_VOWEL) ? [GLIDE] : []),
      ])],
    };
  }),
  distinct: true,
};
