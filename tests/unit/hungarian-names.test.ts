// Names and words that Wiktionary or the word list lacks.
import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const { say, spell } = speakerOf('hu-hu');

it('names that every text about the country has', () => {
  expect(spell('cyrillic-russian', 'debrecen balaton bartók')).toBe('дэбрэцен балатон барток');
  expect(say('győr petőfi')).toBe('ɟˈøːr pˈɛtøːfi');
});

it('"egy" has no doubled letter at the end', () => {
  expect(spell('cyrillic-russian', 'egy')).toBe('эдь');
});
