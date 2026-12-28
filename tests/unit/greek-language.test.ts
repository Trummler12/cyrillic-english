import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const { say, spell, faulty, detect } = speakerOf('el-gr');

it('every entry works', () => expect(faulty()).toEqual([]));

it.each([
  // Several letters for an i, and pairs of letters for one vowel.
  ['είναι ευχαριστώ αύριο', 'ˈine efxaɾistˈo ˈavɾio'],
  // The second letter of a pair has the stress, unless they are two vowels.
  ['παιδί καλοκαίρι τσάι', 'peðˈi kalokˈeɾi tsˈai'],
  // G and ch are said further ahead before e and i. So is k, but scripts would write a t for that.
  ['και χέρι γυναίκα', 'kˈe çˈeɾi jinˈeka'],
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

it('writes a k and a g before e and i', () => {
  expect(spell('kana-katakana', 'και θεσσαλονίκη')).toBe('ケ テサロニキ');
  expect(spell('cyrillic-bulgarian', 'άγγελος')).toBe('ангелос');
});

it('has a d in Hangul', () => expect(spell('hangul-korean', 'παιδί')).toBe('페디'));

it('reads the forms of names by the rules', () => expect(say('αθήνας ελλάδας')).toBe('aθˈinas elˈaðas'));
