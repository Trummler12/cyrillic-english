// How the pronunciations and forms of Wiktionary become entries of a dictionary.
import { describe, expect, it } from 'vitest';
import { toPhonemes, withStress } from '../../scripts/dict/convert.ts';
import { carryOver, marked, reader } from '../../scripts/dict/spelling.ts';
import { unmarked } from '../../scripts/dict/wiktionary.ts';

describe('toPhonemes', () => {
  it.each([
    ['/ˈka.za/', 'k ˈa z a'],
    ['/ˈpit.t͡sa/', 'p ˈi tsː a'],
    ['/ˈmam.ma/', 'm ˈa mː a'],
    // Without a tie, they are two sounds.
    ['/ˈkatsoː/', 'k ˈa t s oː'],
    ['/bɔ̃/', 'b ɔ̃'],
    ['[nʲɪˈmoj]', 'nʲ ɪ m ˈoj'],
    ['/ɡaʁˈsɔ̃/', 'ɡ a ʁ s ˈɔ̃'],
    ['/se(ˈ)ɲoɾ/', 's e ɲ ˈo ɾ'],
    ['/ɔˈjɛ̃/', 'ɔ j ˈɛ̃'],
    ['/iç/', 'i ç'],
  ])('%s', (ipa, expected) => expect(toPhonemes(ipa, [])).toBe(expected));

  it('applies the changes of the language first', () => expect(toPhonemes('/ˈaʋa/', [[/ʋ/g, 'b']])).toBe('ˈa b a'));
  it.each(['/-ta/', '/ˈa.../', '/a b/', '/ʘa/', '//'])('gives up on %s', (ipa) => expect(toPhonemes(ipa, [])).toBeNull());
});

it('marks the only vowel', () => {
  expect(withStress('b ɔ̃')).toBe('b ˈɔ̃');
  expect(withStress('a b a')).toBe('a b a');
  expect(withStress('ˌa b a')).toBe('ˈa b a');
});

describe('reading by rules', () => {
  const read = reader([[/ch/, 'k'], [/c(?=ˈ?i)/, 'tʃ'], [/c/, 'k'], [/ˈ/, 'ˈ'], [/a/, 'a'], [/i/, 'i']]);
  it('takes the first rule that fits', () => expect(['chi', 'ci', 'ca', 'aˈci'].map(read)).toEqual(['k i', 'tʃ i', 'k a', 'a tʃ ˈi']));
  it('gives up on other letters', () => expect(read('cab')).toBeNull());
  it('knows its phonemes', () => expect(() => reader([[/a/, 'å']])).toThrow('Unknown phoneme'));
});

it('finds where the stress is written, and puts it on other forms', () => {
  expect(marked('libro', /[aeiou]/, (text) => text === 'lìbro')).toBe('lìbro');
  expect(marked('libro', /[aeiou]/, () => false)).toBeNull();
  expect(carryOver('lìbro', 'libri')).toBe('lìbri');
  // The stress moves to the ending there.
  expect(carryOver('bràvo', 'bravissimo')).toBeNull();
  expect(carryOver('lìbro', 'altro')).toBeNull();
});

it('leaves out the marks of dictionaries, but not other ones', () => expect(['кни́га', 'йод', 'ñu'].map(unmarked)).toEqual(['книга', 'йод', 'ñu']));
