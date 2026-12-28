import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const { say, spell, faulty, detect } = speakerOf('nl-nl');

it('every entry works', () => expect(faulty()).toEqual([]));

it.each([
  ['huis deur vrouw schrijven', 'hˈœjs dˈøːr vrˈɑw sxrˈɛjvɘn'],
  // g and ch are the same sound in most of the Netherlands.
  ['goed gracht dag', 'xˈut xrˈɑxt dˈɑx'],
  // An open syllable has a long vowel, a closed one a short vowel.
  ['maken bakken boom bom', 'mˈaːkɘn bˈɑkɘn bˈoːm bˈɔm'],
  // d and b are voiceless at the end.
  ['heb hond', 'hˈɛp hˈɔnt'],
  ['politie natuurlijk een', 'poːlˈitsi naːtˈyrlɘk ˈɘn'],
  // Not in Wiktionary with a pronunciation; the rules read them.
  ['veranderen verhaal', 'vɘrˈɑndɘrɘn vɘrhˈaːl'],
])('%s', (words, expected) => expect(say(words)).toBe(expected));

it('has the letters that Dutch names have', () => {
  expect(spell('cyrillic-russian', 'gracht')).toBe('храхт');
  // The weak e is an e, as in names.
  expect(spell('cyrillic-russian', 'water kinderen')).toBe('ватер киндерен');
  expect(spell('cyrillic-kazakh', 'huis deur')).toBe('һөйс дөр');
  expect(spell('hangul-korean', 'schrijven')).toBe('스흐레이벤');
});

it('is told from other languages', () => {
  expect(detect('De kat slaapt op de bank en wil het huis niet uit.')).toEqual(['nl']);
  expect(detect('Zij heeft een nieuwe fiets gekocht, maar hij is al kapot.')).toEqual(['nl']);
  expect(detect('Die Katze schläft auf dem Sofa und will nicht aus dem Haus.')).not.toContain('nl');
});
