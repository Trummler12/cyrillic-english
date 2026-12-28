// Names that everybody knows in the script, and the usual reading of frequent words.
import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const spain = speakerOf('es-es');
const america = speakerOf('es-419');

it('a d at the end stays one in Spain', () => {
  expect(spain.say('madrid ciudad')).toBe('madɾˈid θjudˈad');
  expect(spain.spell('cyrillic-russian', 'madrid')).toBe('мадрид');
});

it('names in Hangul keep their r', () => expect(america.spell('hangul-korean', 'barcelona carlos señor')).toBe('바르셀로나 카를로스 세뇨르'));

it('names in kana have a full u', () => {
  expect(america.spell('kana-katakana', 'juan buenos aires')).toBe('フアン ブエノス アイレス');
  expect(speakerOf('it-it').spell('kana-katakana', 'buono vuole')).toBe('ブオーノ ヴオーレ');
});

it('"muy" is one syllable that ends in j', () => expect(america.spell('cyrillic-serbian', 'muy')).toBe('муј'));
