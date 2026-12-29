import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const { say, spell, faulty, detect } = speakerOf('sr-rs');

it('every entry works', () => expect(faulty()).toEqual([]));

it.each([
  // Every letter has one sound, also those that only Serbian has.
  ['ђак кућа џеп', 'dʑˈak kˈutɕa dʒˈep'],
  ['љубав његов', 'ʎˈubav ɲˈeɡov'],
  // Two sounds where a first part of a word ends between them.
  ['инјекција надживети', 'injektsija nadʒiveti'],
  // The stress is not known, but never on the last of two syllables. An "р" can be a syllable of its own.
  ['човек београд срце', 'tʃˈovek beoɡrad srtse'],
  // Also words that the dictionary lacks, but not what could be an abbreviation.
  ['крагујевцу ђоковић кпј', 'kraɡujevtsu dʑokovitɕ -'],
  // Nor what is read as a longer word.
  ['енгл др проф', '- - -'],
])('%s', (words, expected) => expect(say(words)).toBe(expected));

it('has letters for its sounds in other scripts', () => {
  expect(spell('kana-katakana', 'добро')).toBe('ドブロ');
  expect(spell('cyrillic-serbian', 'књига')).toBe('књига');
});

it('is told from Macedonian, Bulgarian and Russian', () => {
  expect(detect('Мачка је у кући и не жели да изађе, јер је напољу веома хладно.')).toEqual(['sr']);
  expect(detect('Ово је веома добра књига, али немам времена.')).toEqual(['sr']);
  expect(detect('Београд је главни и највећи град Србије.')).toEqual(['sr']);
  expect(detect('Ова е многу добра книга, но немам време.')).toEqual(['mk']);
  expect(detect('Това е много добра книга, но нямам време.')).toEqual(['bg']);
  expect(detect('Это очень хорошая книга, но у меня нет времени.')).toEqual(['ru']);
});
