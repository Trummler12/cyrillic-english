import { type Grapheme, ONSET, type Position, type ScriptPack } from '../script-pack.ts';
import { CLOSED, DONE, FIRST, firsts, lasts, NEEDS, NEEDS_A, OPEN, vowel } from './thai-standard.ts';

// Lao is built like Thai, with fewer letters, and spells English words more by their sound: an r at the end of a syllable
// is not written, as in "ຄອມພິວເຕີ". Unicode has the letters in the same order, so that each is as far from its counterpart.
const DISTANCE = 0x0e80 - 0x0e00;

/** Lao has one letter for the sounds of ซ and ช, and one for ท and ธ. */
const OWN: Readonly<Record<string, string>> = { ซ: 'ຊ', ธ: 'ທ' };
const toLao = (text: string): string => text.replace(/[\u0e01-\u0e4c]/g, (letter) => OWN[letter] ?? String.fromCodePoint(letter.codePointAt(0)! + DISTANCE));

const lao = (one: Grapheme): Grapheme[] => {
  const text = toLao(one.text);
  // An a is written after a ສ before other consonants: "ສະຕາລິນ", but "ເຟຊບຸກ".
  if (!/^[ສຊ]$/.test(text)) return [{ ...one, text }];
  const hiss = { ...one, text: `${text}ະ` };
  return [{ ...hiss, after: ['start'] }, { ...hiss, after: [CLOSED], penalty: 0.3 }];
};
/** Only eight letters can end a syllable by the rules, of which ບ and ດ stand for p and t: "ອິນເຕີເນັດ". */
const LAST: Readonly<Record<string, string>> = { ຢ: 'ຍ', ປ: 'ບ', ຕ: 'ດ' };
const last = (one: Grapheme): Grapheme => {
  const text = one.sounds === 'z' ? toLao(one.text).replace('ຊ', 'ສ') : toLao(one.text);
  return { ...one, text: LAST[text] ?? text };
};

type Limits = Partial<Grapheme>;
/** A form with a consonant after it, and one without. */
const pair = (closed: string, open: string, sounds: string, limits: Limits = {}): Grapheme[] => [
  ...vowel(closed, sounds, closed === 'ັ' ? NEEDS_A : NEEDS, { notAtEnd: true, ...limits }), ...vowel(open, sounds, CLOSED, limits),
].map((one) => ({ ...one, text: one.text.replace('อ', 'ອ') }));
const same = (text: string, sounds: string, limits: Limits = {}, leaves: Position = OPEN): Grapheme[] => vowel(text, sounds, leaves, limits)
  .map((one) => ({ ...one, text: one.text.replace('อ', 'ອ') }));
const GLIDE: Limits = { full: false };
/** British has no r there. */
const SILENT: Limits = { penalty: 0.2, except: ['en-gb'] };

const vowels: Grapheme[] = [
  ...pair('ັ', 'ະ', 'a', { length: 'short' }), ...same('າ', 'a', { length: 'long' }), ...pair('ັ', 'ະ', 'ʌ', { length: 'short', penalty: 0.15 }),
  // A word that begins with a schwa.
  { text: `${ONSET}ອະ`, sounds: 'ə', after: ['start'], leaves: CLOSED, full: true, strict: true, length: 'short' },
  ...same('ິ', 'ɪ'), ...same('ີ', 'i'), ...same('ຸ', 'ʊ'), ...same('ູ', 'u'), ...same('ຶ', 'ɯ'),
  // As in "ອິນເຕີເນັດ".
  ...pair('ເັ', 'ເ', 'ɛ', { length: 'short' }), ...same('ເ', 'ɛ', { length: 'long' }), ...same('ເ', 'e'), ...same('ເ', 'e j', GLIDE), ...same('ແ', 'æ'),
  ...same('ໂ', 'o'), ...same('ໂ', 'o w', GLIDE), ...same('ໂ', 'ɞ w', { ...GLIDE, penalty: 0.1 }),
  // As in "ລອນດອນ" and "ຟລໍຣິດາ".
  ...pair('ອ', 'ໍ', 'ɔ'),
  ...pair('ເິ', 'ເິ', 'ɤ', { length: 'short' }), ...same('ເີ', 'ɤ', { length: 'long' }), ...same('ເີ', 'ø', { penalty: 0.2 }), ...same('ຶ', 'y', { penalty: 0.2 }),
  ...same('ໄ', 'a j', GLIDE, CLOSED), ...same('ເົາ', 'a w', GLIDE, CLOSED), ...same('ອຍ', 'ɔ j', GLIDE, CLOSED),
  // As in "ໂຄຣມຽມ" and "ອິນເດຍ".
  ...pair('ຽ', 'ເຍ', 'i ə', { penalty: 0.1 }), ...pair('ວ', 'ົວ', 'u ə'),
  { text: 'ິວ', sounds: 'j u', after: [FIRST], leaves: CLOSED, strict: true, penalty: 0.05 },

  // The r is not written: "ກາກບອນ", "ເບີລິນ".
  ...['ɑ ɹ', 'a r'].flatMap((sounds) => same('າ', sounds, sounds === 'a r' ? { except: ['en'], penalty: 0.25 } : SILENT)),
  ...['ɔ ɹ', 'ɔ r'].flatMap((sounds) => pair('ອ', 'ໍ', sounds, sounds === 'ɔ r' ? { except: ['en'], penalty: 0.25 } : SILENT)),
  ...['ɜ ɹ', 'ə ɹ'].flatMap((sounds) => same('ເີ', sounds, SILENT)), ...same('ແ', 'ɛ ɹ', SILENT),
  ...['i ɹ', 'ɪ ɹ'].flatMap((sounds) => pair('ຽ', 'ເຍ', sounds, SILENT)), ...['u ɹ', 'ʊ ɹ'].flatMap((sounds) => pair('ວ', 'ົວ', sounds, SILENT)),
  ...same('ໄ', 'a j ɹ', { ...SILENT, ...GLIDE }, CLOSED),
  // The usual form of "-ter", as in "ຄອມພິວເຕີ".
  { text: `${ONSET}ຕເີ`, sounds: 't ə ɹ', after: DONE, leaves: OPEN, full: true, strict: true, ...SILENT },
  // It is heard before another vowel.
  { text: `ເີ${ONSET}ຣ`, sounds: 'ɜ ɹ', after: [FIRST], leaves: FIRST, full: true, strict: true, notAtEnd: true, ...SILENT },
];

export const laoStandard: ScriptPack = {
  lang: 'lo',
  doubled: 'none',
  graphemes: [...firsts.flatMap(lao), ...vowels, ...lasts.filter(({ text }) => !text.startsWith('ร')).map(last)],
  leading: 'ເແໂໄ',
  distinct: true,
};
