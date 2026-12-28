import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const { say, spell, faulty, detect } = speakerOf('fr-fr');

it('every entry works', () => expect(faulty()).toEqual([]));

it.each([
  // The stress is always on the last vowel that is no schwa.
  ['petit montagne quatre', 'pətˈi mɔ̃tˈaɲ kˈatʁ'],
  ['le que', 'lˈə kˈə'],
  ['un bon vin blanc', 'ˈœ̃ bˈɔ̃ vˈɛ̃ blˈɑ̃'],
  // Silent endings.
  ['parle parles parlent parlaient grands', 'pˈaʁl pˈaʁl pˈaʁl paʁlˈɛ ɡʁˈɑ̃'],
  // The noun, not the rare verb with the same letters.
  ['président nations content', 'pʁezidˈɑ̃ nasjˈɔ̃ kɔ̃tˈɑ̃'],
  ['samedi monsieur femme huit', 'samdˈi məsjˈø fˈam ɥˈit'],
])('%s', (words, expected) => expect(say(words)).toBe(expected));

it('puts words with an apostrophe together', () => {
  expect(say("l'eau j'ai c'est qu'il quelqu'un")).toBe('lˈo ʒˈe sˈɛ kˈil kɛlkˈœ̃');
  expect(say("aujourd'hui")).toBe('oʒuʁdɥˈi');
});

it('keeps both readings of words that only the sentence tells apart', () => {
  expect(say('plus')).toBe('plˈy|plˈys');
  expect(say('tous')).toBe('tˈu|tˈus');
});

it('is spelled as names and loanwords from French are', () => {
  expect(spell('cyrillic-russian', 'bonjour')).toBe('бонжур');
  expect(spell('cyrillic-serbian', 'bonjour')).toBe('бонжур');
  expect(spell('kana-katakana', 'bonjour petit premier')).toBe('ボンジュル プティ プルミエ');
  expect(spell('hangul-korean', 'bonjour petit')).toBe('봉주르 프티');
  expect(spell('devanagari-hindi', 'pain')).toBe('पें');
});

it('is told from other languages', () => {
  expect(detect("Le chat dort sur le canapé et ne veut pas sortir de la maison.")).toEqual(['fr']);
  expect(detect("L'université a été fondée par les étudiants de la ville.")).toEqual(['fr']);
  expect(detect('Il gatto dorme sul divano e non vuole uscire dalla casa.')).not.toContain('fr');
});
