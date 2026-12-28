// Names and loanwords that other languages know in one spelling, and forms that only the rules read.
import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const brazil = speakerOf('pt-br');
const portugal = speakerOf('pt-pt');

it('a plural sounds like its singular', () => {
  expect(brazil.say('famílias adversários')).toBe('famˈiljɐs adveɾsˈaɾjus');
  expect(brazil.say('angustiantes barzinhos famosos')).toBe('ɐ̃ɡustʃiˈɐ̃tʃis baɾzˈiɲus famˈɔzus');
  expect(portugal.say('arquibancadas')).toBe('ɐɾkibɐ̃kˈadɐʃ');
});

it('common words are not the rarer reading', () => expect(brazil.spell('cyrillic-russian', 'quando quanto uma')).toBe('куанду куанту ума'));

it('an m before p and b stays one', () => {
  expect(brazil.spell('cyrillic-russian', 'samba tempo')).toBe('самба темпу');
  expect(portugal.spell('greek-modern', 'tempo')).toBe('τέμπου');
  expect(brazil.spell('hangul-korean', 'samba')).toBe('삼바');
});

it('names in Hangul have an ㅏ', () => expect(brazil.spell('hangul-korean', 'maria lisboa')).toBe('마리아 리즈보아'));
