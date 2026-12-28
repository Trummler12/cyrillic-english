// Names, and words that Wiktionary lacks but that only Romanian can have.
import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const { say, spell } = speakerOf('ro-ro');

it('knows places and people', () => {
  expect(spell('cyrillic-bulgarian', 'transilvania')).toBe('трансилваниа');
  expect(spell('kana-katakana', 'eminescu')).toBe('エミネスク');
});

it('reads words with letters that hardly any other language has', () => {
  expect(say('căpitane')).toBe('kəpitˈane');
  expect(say('direcţiile')).toBe('direktsiˈile');
});
