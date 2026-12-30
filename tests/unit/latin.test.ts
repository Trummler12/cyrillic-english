import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

it.each([
  ['en-us', 'large down young thing', 'lardž daun jang ting'],
  // Soft consonants have letters of their own, and a j stands between i and a.
  ['it-it', 'famiglia gnocchi italia', 'familja njoki italija'],
  ['hu-hu', 'gyerek', 'đerek'],
  ['pl-pl', 'życie', 'žiće'],
  // Serbian is only written in other letters.
  ['sr-rs', 'београд људи', 'beograd ljudi'],
  // Croatian itself stays as it is, should someone want it respelled.
  ['hr-hr', 'ljubav njegov đak kuća džep', 'ljubav njegov đak kuća džep'],
] as const)('Croatian spelling of %s: %s', (dialect, words, expected) => expect(speakerOf(dialect).spell('latin-croatian', words)).toBe(expected));

it.each([
  ['en-us', 'large jungle down young thing', 'larc cangıl daun yang ting'],
  // Vowels that few other spellings tell apart.
  ['en-us', 'bird letter', 'börd letır'],
  ['de-de', 'schön über', 'şön üba'],
  ['fr-fr', 'rue bonjour', 'rü bonjur'],
  ['it-it', 'italia famiglia', 'italya familya'],
  ['es-es', 'zapato', 'sapato'],
  ['tr-tr', 'çocuk güzel ışık italya', 'çocuk güzel ışık italya'],
] as const)('Turkish spelling of %s: %s', (dialect, words, expected) => expect(speakerOf(dialect).spell('latin-turkish', words)).toBe(expected));
