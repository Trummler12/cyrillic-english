import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const { say, spell, faulty, detect } = speakerOf('mk-mk');

it('every entry works', () => expect(faulty()).toEqual([]));

it.each([
  // The stress is on the third syllable from the end, except in words from other languages.
  ['универзитетот литература', 'univerzˈitetot literatˈura'],
  ['треба сега', 'trˈeba sˈeɡa'],
  // The letters that only Macedonian has.
  ['куќа ѓаво ѕвезда џез', 'kˈuca ɟˈavo dzvˈezda dʒˈes'],
  // Consonants are voiceless at the end.
  ['град љубов', 'ɡrˈat ʎˈubof'],
  // An "р" can be a syllable of its own, and have the stress.
  ['држава смрт', 'drʒava smrt'],
  ['срце прва брзо', 'srtse prva brzo'],
  ['но таа да прваче', 'nˈo tˈaa dˈa prvatʃe'],
  // With the letter of the alphabet and with the one that keyboards have.
  ['сѐ сè', 'sˈe sˈe'],
])('%s', (words, expected) => expect(say(words)).toBe(expected));

it('has letters for its sounds in other scripts', () => {
  expect(spell('kana-katakana', 'добро')).toBe('ドブロ');
  expect(spell('cyrillic-russian', 'јас')).toBe('яс');
});

it('is told from Bulgarian, Russian and Ukrainian', () => {
  expect(detect('Мачката е во куќата и не сака да излезе, бидејќи надвор е многу студено.')).toEqual(['mk']);
  expect(detect('Ова е многу добра книга, но немам време.')).toEqual(['mk']);
  expect(detect('Скопје е главен град на Македонија и најголем град во државата.')).toEqual(['mk']);
  expect(detect('Това е много добра книга, но нямам време.')).toEqual(['bg']);
  expect(detect('Котката спи на дивана и не иска да излиза, защото навън е студено.')).toEqual(['bg']);
  expect(detect('Это очень хорошая книга, но у меня нет времени.')).toEqual(['ru']);
});
