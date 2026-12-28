import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const { say, spell, faulty, detect } = speakerOf('pl-pl');

it('every entry works', () => expect(faulty()).toEqual([]));

it.each([
  // "ci", "si" and "dzi" before a vowel are a single soft consonant.
  ['dziękuję szczęście ciebie', 'dʑɛŋkˈujɛ ʂtʂˈɛ̃ɕtɕɛ tɕˈɛbjɛ'],
  // Next to each other, consonants are all voiced or all voiceless, and voiceless at the end.
  ['chleb książka wszystko prośba', 'xlˈɛp kɕˈɔ̃ʂka fʂˈɨstkɔ prˈɔʑba'],
  ['rzeka przez morze', 'ʐˈɛka pʂˈɛs mˈɔʐɛ'],
  // The nasal vowels end in the consonant that suits the next one.
  ['ręka zęby piątek', 'rˈɛŋka zˈɛmbɨ pjˈɔntɛk'],
  ['w z i', 'v z ˈi'],
])('%s', (words, expected) => expect(say(words)).toBe(expected));

it('the stress is on the last syllable but one, except in some forms', () => {
  expect(say('kobieta kobietami')).toBe('kɔbjˈɛta kɔbjɛtˈami');
  expect(say('byliśmy zrobiłbym')).toBe('bˈɨliɕmɨ zrˈɔbiwbɨm');
});

it('uses what other scripts have for the same sounds', () => {
  expect(spell('cyrillic-russian', 'rzeka życie')).toBe('жека жиче');
  expect(spell('cyrillic-serbian', 'dzień ciągle')).toBe('ђењ ћонгле');
  expect(spell('kana-katakana', 'dziękuję')).toBe('ジェンクイェ');
});

it('is told from other languages', () => {
  expect(detect('Kot śpi na kanapie i nie chce wyjść z domu.')).toEqual(['pl']);
  expect(detect('To jest bardzo dobra książka, ale nie mam czasu.')).toEqual(['pl']);
  expect(detect('Kočka spí na pohovce a nechce jít ven.')).not.toContain('pl');
});
