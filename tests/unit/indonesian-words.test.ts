// The w, words with "an" after a k, and words that only their spelling shows to be Indonesian.
import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const { dictionary, say, spell } = speakerOf('id-id');

it('has a в for w, but not at the end', () => {
  expect(spell('cyrillic-russian', 'wanita jawa sulawesi pulau')).toBe('ванита джава сулавеси пулау');
  expect(spell('cyrillic-bulgarian', 'wanita pulau')).toBe('ванита пулау');
  expect(spell('cyrillic-serbian', 'jawa pulau')).toBe('џава пулау');
});

it('knows the name of the country and the short form of "yang"', () => expect(say('indonesia yg')).toBe('indonˈesia jˈaŋ'));

it('finds the stem in front of "an" and "kan"', () => expect(say('tembakan tekannya')).toBe('tembˈakan təkˈanɲa'));

it('knows words that Wiktionary lacks', () => expect(['minggir', 'konyol', 'pertunjukan', 'entah'].filter((word) => !dictionary.has(word))).toEqual([]));

it('leaves out abbreviations', () => expect([...dictionary.keys()].filter((word) => !/[aeiou]/.test(word))).toEqual(['yg']));
