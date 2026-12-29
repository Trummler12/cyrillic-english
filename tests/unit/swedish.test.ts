import { expect, it } from 'vitest';
import type { ScriptVariant } from '../../src/shared/catalog.ts';
import { speakerOf } from './speaker.ts';

const swedish = speakerOf('sv-se');

it('every entry works', () => expect(swedish.faulty()).toEqual([]));

it.each([
  // Before i, e, y, ä and ö, a k, a g and an sk are soft.
  ['kött göra sked', 'ɕˈœt jˈœːra ʂˈeːd'],
  ['skola kaffe gata', 'skˈuːla kˈafːɘ ɡˈɑːta'],
  // The ways to write the sound of "sju".
  ['sju stjärna skjorta station', 'ʂˈʉː ʂˈɛːrna ʂˈuːrta staʂˈuːn'],
  // A vowel is long before one consonant, but not before two.
  ['glas glass vit vitt', 'ɡlˈɑːs ɡlˈas vˈiːt vˈɪt'],
  ['sjön från syn', 'ʂˈøːn frˈoːn sˈyːn'],
  // Loanwords have the stress near the end.
  ['ekonomisk professor militär festival studerar', 'ɛkɔnˈuːmɪsk prɔfˈɛsːʊr mɪlɪtˈɛːr fɛstɪvˈɑːl stʉ̞dˈeːrar'],
  // Words that are said in another way than they are written.
  ['jag och det de mig hade', 'jˈɑː ˈɔ dˈeː dˈɔm mˈɛj hˈadːɘ'],
])('%s', (words, expected) => expect(swedish.say(words)).toBe(expected));

it('has "rt", "rd" and "rst" from Wiktionary, which writes them as one sound', () => {
  expect(swedish.spell('cyrillic-russian', 'stort världen först rapport')).toBe('стурт верден ферст рапорт');
});

it('has an e in front of an r, which only sounds more open', () => {
  expect(swedish.spell('kana-katakana', 'värmland bergman')).toBe('ヴェルムランド ベリマン');
});

it.each<[ScriptVariant, string]>([
  // The soft k is a ч in names, but the sound of "sju" is not: "Линчёпинг", "Шёвде".
  ['cyrillic-russian', 'чёпинг шён шу лунд кунген'], ['cyrillic-serbian', 'ћепинг шен шу лунд кунген'], ['kana-katakana', 'シェーピング シェーン シュー ルンド クンゲン'],
])('is spelled in %s as names are', (variant, expected) => expect(swedish.spell(variant, 'köping sjön sju lund kungen')).toBe(expected));

it('keeps the letter of a weak o, which sounds like an u', () => {
  expect(swedish.spell('cyrillic-russian', 'oktober politik procent moskva radio')).toBe('октубер политик просент москва радио');
  expect(swedish.spell('kana-katakana', 'november politik')).toBe('ノヴェンベル ポリティーク');
});

it.each([
  ['björn ystad halland', 'бьёрн истад халланд'],
  ['deltog ledamot kvadratkilometer', 'делтуг ледамут квадратчилометер'],
])('has names and compounds as they are said: %s', (words, expected) => expect(swedish.spell('cyrillic-russian', words)).toBe(expected));

it('is told from its neighbours', () => {
  expect(swedish.detect('Katten ligger i soffan och vill inte gå ut.')).toEqual(['sv']);
  expect(swedish.detect('Det är en bok som jag har läst.')).toEqual(['sv']);
  expect(swedish.detect('Katten ligger på sofaen og vil ikke gå ut.')).toEqual(['no']);
  expect(swedish.detect('Katten ligger i sofaen og vil ikke gå ud.')).toEqual([]);
  expect(swedish.detect('Der Hund liegt im Haus und will nicht hinaus.')).toEqual(['de']);
});
