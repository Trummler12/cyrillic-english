import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const { say, spell, faulty, detect } = speakerOf('el-gr');

it('every entry works', () => expect(faulty()).toEqual([]));

it.each([
  // Several letters for an i, and pairs of letters for one vowel.
  ['είναι ευχαριστώ αύριο', 'ˈine efxaɾistˈo ˈavɾio'],
  // The second letter of a pair has the stress, unless they are two vowels.
  ['παιδί καλοκαίρι τσάι', 'peðˈi kalocˈeɾi tsˈai'],
  // K, g and ch are said further ahead before e and i.
  ['και χέρι γυναίκα', 'cˈe çˈeɾi jinˈeka'],
  // An i in front of the vowel with the stress is no syllable.
  ['παιδιά για ποιος', 'peðjˈa jˈa pjˈos'],
  // A second stress only comes from the next word.
  ['οικογένειά', 'ikojˈenia'],
])('%s', (words, expected) => expect(say(words)).toBe(expected));

it('has letters for its sounds in other scripts', () => {
  expect(spell('cyrillic-russian', 'καλό')).toBe('кало');
  expect(spell('kana-katakana', 'νερό')).toBe('ネロ');
});

it('is told from other languages', () => {
  expect(detect('Η γάτα κοιμάται στον καναπέ και δεν θέλει να βγει από το σπίτι.')).toEqual(['el']);
  expect(detect('The cat sleeps on the sofa.')).not.toContain('el');
});

it('has the th sounds as names in other scripts do', () => {
  expect(spell('cyrillic-russian', 'παιδί αθήνα')).toBe('педи афина');
  expect(spell('cyrillic-bulgarian', 'αθήνα')).toBe('атина');
  expect(spell('kana-katakana', 'παιδί αθήνα')).toBe('ペディ アティナ');
});
