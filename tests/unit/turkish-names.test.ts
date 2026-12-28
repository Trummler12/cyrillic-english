// Names, which are spelled as regularly as words, and words that the list of counts has with a capital "İ".
import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const { say, spell } = speakerOf('tr-tr');

it('knows places and what comes from them', () => {
  expect(say('avrupa almanlar fenerbahçe')).toBe('avɾupˈa almanlˈaɾ feneɾbahtʃˈe');
});

it('knows words that begin with "İ"', () => {
  expect(say('izmir ingiltere')).toBe('ˈizmiɾ inɡilteɾˈe');
  expect(spell('cyrillic-russian', 'izmir')).toBe('измир');
});
