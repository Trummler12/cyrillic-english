import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const { say, spell, faulty, detect } = speakerOf('ro-ro');

it('tells ț from a t in front of an s', () => expect(spell('cyrillic-russian', 'țară optsprezece')).toBe('цара оптспрезече'));

it('writes ă with an э in Russian', () => {
  expect(['să', 'că', 'către', 'fără', 'țări'].map((word) => spell('cyrillic-russian', word))).toEqual(['сэ', 'кэ', 'кэтре', 'фэра', 'цари']);
});

it('every entry works', () => expect(faulty()).toEqual([]));

it.each([
  ['casă mulțumesc încă', 'kˈasə multsumˈesk ˈɨnkə'],
  // The e and i after c and g only say how these sound.
  ['ceai făcea ochi', 'tʃˈaj fətʃˈa okˈi'],
  // Two vowels, and an i at the end, as in "Timișoara" and "Ploiești".
  ['soare oameni', 'sˈoare ˈoameni'],
  ['copii', 'kopˈi'],
])('%s', (words, expected) => expect(say(words)).toBe(expected));

it('knows words with either hook below s and t', () => expect(say('mulţumesc populații')).toBe('multsumˈesk populˈatsi'));

it('has letters for its sounds in other scripts', () => {
  expect(spell('cyrillic-russian', 'soare')).toBe('соаре');
  expect(spell('cyrillic-serbian', 'casă')).toBe('каса');
  expect(spell('kana-katakana', 'oameni')).toBe('オアメニ');
});

it('is told from other languages', () => {
  expect(detect('Pisica doarme pe canapea și nu vrea să iasă din casă.')).toEqual(['ro']);
  expect(detect('Este o carte foarte bună, dar nu am timp.')).toEqual(['ro']);
  expect(detect('El gato duerme en el sofá y no quiere salir.')).not.toContain('ro');
});
