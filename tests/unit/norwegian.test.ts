import { expect, it } from 'vitest';
import { defaultLanguages, type ScriptVariant } from '../../src/shared/catalog.ts';
import { speakerOf } from './speaker.ts';

const norwegian = speakerOf('nb-no');

it('every entry works', () => expect(norwegian.faulty()).toEqual([]));

it.each([
  // Before i, y, ei and øy, a k, a g and an sk are soft.
  ['kirke kjøre gi ski', 'çˈɪrkɘ çˈøːrɘ jˈiː ʃˈiː'],
  ['kaffe gate skole', 'kˈafːɘ ɡˈɑːtɘ skˈuːlɘ'],
  // The ways to write the sound of "sj".
  ['sjø skjønner skjorte stasjon', 'ʃˈøː ʃˈœnːɘr ʃˈʊrtɘ staʃˈuːn'],
  // A vowel is long before one consonant, but not before two.
  ['tak takk vin vind', 'tˈɑːk tˈak vˈiːn vˈɪn'],
  // Diphthongs.
  ['jeg nei øya sau', 'jˈæj nˈæj ˈœjːa sˈæw'],
  // Loanwords have the stress near the end.
  ['politi professor militær festival studerer frekvens', 'pɔlɪtˈiː prʊfˈɛsːʊr mɪlɪtˈɛːr fɛstɪvˈɑːl stʉ̞dˈeːrɘr frɛkvˈɛns'],
  // The t is silent in "the house", but not in "thrown".
  ['huset kastet', 'hˈʉːsɘ kˈastɘt'],
  // Words that are said in another way than they are written.
  ['og det de hva land god', 'ˈɔ dˈeː dˈiː vˈɑː lˈan ɡˈuː'],
])('%s', (words, expected) => expect(norwegian.say(words)).toBe(expected));

it('has an e in front of an r, which only sounds more open', () => expect(norwegian.spell('kana-katakana', 'bergen')).toBe('ベルゲン'));

it.each<[ScriptVariant, string]>([
  ['cyrillic-russian', 'тронхейм трумсё берген хел'], ['cyrillic-ukrainian', 'тронгейм трумсе берґен хел'], ['kana-katakana', 'トロンハイム トルムセー ベルゲン ヘル'],
])('is spelled in %s as names are', (variant, expected) => expect(norwegian.spell(variant, 'trondheim tromsø bergen kjell')).toBe(expected));

it.each([
  ['a weak o by its letter', 'oktober politikk kommune', 'октубер политик комуне'],
  ['months, which the rules would stress elsewhere', 'januar desember', 'януар десембер'],
  ['names as they are usual', 'bjørn åse maria', 'бьёрн осе мариа'],
  ['ё for a short ø too', 'trøndelag høyre første', 'трёнделаг хёйре фёрсте'],
  ['compounds', 'deltok overtok', 'делтук овертук'],
])('spells %s', (_what, words, expected) => expect(norwegian.spell('cyrillic-russian', words)).toBe(expected));

it.each([
  ['a silent g, and a soft one behind a prefix', 'også begynte utgitt', 'ˈɔsːɔ bɛjˈʏntɘ ˈʉːtjɪt'],
  ['months', 'juni juli september', 'jˈʉːnɪ jˈʉːlɪ sɛptˈɛmbɘr'],
  ['the same stress in every form', 'kommune kommunen kommuner', 'kʊmˈʉːnɘ kɔmˈʉːnɘn kɔmˈʉːnɘr'],
  ['French words', 'regissør arrangert', 'rɛʃɪsˈøːr aranʃˈeːrt'],
  ['"for-" and "fore-"', 'foreldre foreslo', 'fɔrˈɛldrɘ fˈoːrɛslɔ'],
  ['one main stress only', 'europa italia', 'æwrˈuːpa ɪtˈɑːlɪa'],
])('reads %s', (_what, words, expected) => expect(norwegian.say(words)).toBe(expected));

it.each(['no', 'nb', 'nb-NO'])('is on from the start in a browser in %s', (system) => expect(defaultLanguages(system)[0]).toEqual({ id: 'no', on: true, variant: 'nb-no' }));

it('is told from its neighbours', () => {
  expect(norwegian.detect('Katten ligger på sofaen og vil ikke gå ut.')).toEqual(['no']);
  expect(norwegian.detect('Hun ble født i Bergen, men bor nå i Oslo.')).toEqual(['no']);
  // Danish would only differ in words that neither list has.
  expect(norwegian.detect('Det er en bok som jeg har lest.')).toEqual([]);
  expect(norwegian.detect('Katten ligger i sofaen og vil ikke gå ud.')).toEqual([]);
  expect(norwegian.detect('Katten ligger i soffan och vill inte gå ut.')).toEqual(['sv']);
  expect(norwegian.detect('Der Hund liegt im Haus und will nicht hinaus.')).toEqual(['de']);
});
