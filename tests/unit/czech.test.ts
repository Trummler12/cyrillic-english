import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const { say, spell, faulty, detect } = speakerOf('cs-cz');

it('every entry works', () => expect(faulty()).toEqual([]));

it.each([
  // "ě" and "i" soften d, t and n; after b, p, v and f an "ě" has a j, and after m an ň.
  ['děti tělo město běžet', 'ɟˈɛcɪ cˈɛlo mɲˈɛsto bjˈɛʒɛt'],
  ['chléb když kde sbor', 'xlˈɛːp ɡdˈɪʃ ɡdˈɛ zbˈor'],
  ['řeka přítel', 'r̝ˈɛka pr̝ˈiːtɛl'],
  // The j of these forms is silent for nearly everyone.
  ['jsem jsou', 'sˈɛm sˈow'],
  // Put together with "ne".
  ['nemůžeš', 'nˈɛmuːʒɛʃ'],
])('%s', (words, expected) => expect(say(words)).toBe(expected));

it('has long vowels where the script does', () => {
  expect(spell('kana-katakana', 'káva')).toBe('カーヴァ');
});

it('is told from other languages', () => {
  expect(detect('Kočka spí na pohovce, protože nechce jít ven.')).toEqual(['cs']);
  expect(detect('Tohle je velmi dobrá kniha, ale nemám čas.')).toEqual(['cs']);
  expect(detect('Kot śpi na kanapie i nie chce wyjść z domu.')).not.toContain('cs');
});
