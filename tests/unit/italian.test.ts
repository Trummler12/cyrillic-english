import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const { say, spell, faulty, detect } = speakerOf('it-it');

it('every entry works', () => expect(faulty()).toEqual([]));

it.each([
  ['casa città perché così', 'kˈaːsa tʃitːˈa perkˈɛ kozˈi'],
  // Long before a single consonant, and doubled ones are heard.
  ['pala palla nono nonno', 'pˈaːla pˈalːa nˈɔːno nˈɔnːo'],
  ['gli figlio bagno scienza ghiaccio', 'ʎˈi fˈiʎo bˈaɲo ʃˈɛntsa ɡjˈatʃːo'],
  ['pizza mezzo zio azione', 'pˈitsːa mˈɛdzːo dzˈiːo atsjˈoːne'],
  // Wiktionary does not say how these sound; the rules read them.
  ['trovato trovavano buona della', 'trovˈaːto trovˈaːvano bwˈɔːna dˈelːa'],
  ['aiutarmi facendolo bravissima', 'ajutˈarmi fatʃˈɛndolo bravˈisːima'],
])('%s', (words, expected) => expect(say(words)).toBe(expected));

it('puts words with an apostrophe together', () => {
  expect(say("l'amico dell'acqua c'è un'idea")).toBe('lamˈiːko delːˈakːwa tʃˈɛ unidˈɛːa');
  expect(say("x'amico l'xyz")).toBe('- -');
});

it('keeps both readings of words that only the sentence tells apart', () => expect(say('ancora')).toBe('ankˈoːra|ˈankora'));

it('is spelled as loanwords and names from Italian are', () => {
  expect(spell('cyrillic-russian', 'pizza spaghetti famiglia roma')).toBe('пицца спагетти фамилья рома');
  expect(spell('cyrillic-serbian', 'pizza cappuccino')).toBe('пица капучино');
  expect(spell('kana-katakana', 'pizza roma giorno spaghetti')).toBe('ピッツァ ローマ ジョルノ スパゲッティ');
  expect(spell('hangul-korean', 'spaghetti roma mamma')).toBe('스파게티 로마 맘마');
  expect(spell('greek-modern', 'pizza roma ciao')).toBe('πίτσα ρώμα τσάο');
  expect(spell('devanagari-hindi', 'roma')).toBe('रोमा');
});

it('is told from other languages', () => {
  expect(detect("Il gatto dorme sul divano e non vuole uscire dalla casa.")).toEqual(['it']);
  expect(detect("L'università è stata fondata nel 1088 dagli studenti.")).toEqual(['it']);
  expect(detect('El gato duerme en el sofá y no quiere salir de la casa.')).not.toContain('it');
});
