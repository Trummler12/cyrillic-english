import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const { say, spell, faulty, detect } = speakerOf('fi-fi');

it('every entry works', () => expect(faulty()).toEqual([]));

it.each([
  // Every letter has one sound, and two of the same are a long one.
  ['hyvä talo tuuli tulli', 'hˈyvæ tˈɑlo tˈuːli tˈulːi'],
  ['kenkä kengät kaupunki', 'kˈeŋkæ kˈeŋɡæt kˈɑupuŋki'],
  ['työ yö', 'tˈyø ˈyø'],
])('%s', (words, expected) => expect(say(words)).toBe(expected));

it('has long sounds where the script does', () => {
  expect(spell('kana-katakana', 'sauna')).toBe('サウナ');
});

it('is told from other languages', () => {
  expect(detect('Kissa nukkuu sohvalla eikä halua mennä ulos, koska on kylmä.')).toEqual(['fi']);
  expect(detect('Tämä on todella hyvä kirja, mutta minulla ei ole aikaa.')).toEqual(['fi']);
  expect(detect('A macska a kanapén alszik, és nem akar kimenni.')).not.toContain('fi');
});

it('writes an ä as Finnish names have it in Cyrillic', () => {
  expect(spell('cyrillic-russian', 'järvi')).toBe('ярви');
  expect(spell('cyrillic-ukrainian', 'pää')).toBe('пя');
});

it('puts together the words that Finnish joins freely', () => {
  expect(say('villikissoja')).toBe('vˈilːikˌisːojɑ');
  expect(say('johnson')).toBe('-');
});
