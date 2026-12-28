import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const { say, spell, faulty, detect } = speakerOf('id-id');

it('every entry works', () => expect(faulty()).toEqual([]));

it.each([
  // An e is mostly a schwa, which never has the stress; dictionaries tell where it is not.
  ['selamat besar enak desa', 'səlˈamat bəsˈar ˈenak dˈesa'],
  // Pairs of letters for one sound.
  ['orang nyanyi syarat', 'ˈoraŋ ɲˈaɲi ʃˈarat'],
  ['pantai kerbau air laut', 'pˈantaj kərbˈaw ˈair lˈaut'],
  // Beginnings and endings that change the first consonant.
  ['menulis tulisannya merahnya', 'mənˈulis tulisˈanɲa merˈahɲa'],
])('%s', (words, expected) => expect(say(words)).toBe(expected));

it('has letters for its sounds in other scripts', () => {
  // As in "Семаранг" and "スマラン".
  expect(spell('cyrillic-russian', 'jakarta selamat')).toBe('джакарта селамат');
  expect(spell('kana-katakana', 'bandung selamat')).toBe('バンドゥン スラマット');
});

it('knows places and people', () => expect(spell('cyrillic-russian', 'papua majapahit soekarno')).toBe('папуа маджапахит сукарно'));

it('is told from other languages', () => {
  expect(detect('Kucing itu tidur di sofa dan tidak mau keluar dari rumah.')).toEqual(['id']);
  expect(detect('The cat sleeps on the sofa.')).not.toContain('id');
});
