// "ie" and "ia" after a soft consonant, consonants that carry a syllable, and names.
import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const { say, spell } = speakerOf('sk-sk');

it('has no j of its own after a soft consonant', () => {
  expect(say('nie dieťa ľudia')).toBe('ɲˈe ɟˈeca ʎˈuɟa');
  expect(spell('hangul-korean', 'nie')).toBe('녜');
  // Others keep it.
  expect(say('viem')).toBe('vjˈem');
});

it('writes a long r and l once', () => expect(spell('cyrillic-russian', 'vŕba stĺp')).toBe('врба стлп'));

it('knows names and past forms', () => {
  expect(spell('cyrillic-serbian', 'tatry štúr')).toBe('татри штур');
  expect(say('stratila')).toBe('strˈacila');
});
