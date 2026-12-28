import { describe, expect, it } from 'vitest';
import { newLanguage } from '../../src/shared/catalog.ts';
import { speakerOf } from './speaker.ts';

const brazil = speakerOf('pt-br');
const portugal = speakerOf('pt-pt');

it.each([['pt-br', brazil], ['pt-pt', portugal]] as const)('every entry of %s works', (_, { faulty }) => expect(faulty()).toEqual([]));

it.each([
  ['não pão mãe', 'nˈɐ̃w̃ pˈɐ̃w̃ mˈɐ̃j̃', 'nˈɐ̃w̃ pˈɐ̃w̃ mˈɐ̃j̃'],
  // Only Brazil has the sounds of "jeep" and "cheap" before an i, which a final e is as well.
  ['cidade dia gente', 'sidˈadʒi dʒˈiɐ ʒˈẽtʃi', 'sidˈadɨ dˈiɐ ʒˈẽtɨ'],
  // An r at the start and rr, and the one before a consonant.
  ['rio carro porta', 'hˈiu kˈahu pˈɔɾtɐ', 'ʁˈiu kˈaʁu pˈɔɾtɐ'],
  // l and s at the end of a syllable.
  ['brasil português', 'bɾazˈiw poɾtuɡˈejs', 'bɾɐzˈil puɾtuɡˈeʃ'],
  // Wiktionary does not say how these sound; the rules read them.
  ['minutos ligou regras tentando', 'minˈutus liɡˈow hˈɛɡɾɐs tẽtˈɐ̃du', 'minˈutuʃ liɡˈow ʁˈɛɡɾɐʃ tẽtˈɐ̃du'],
])('%s', (words, brazilian, european) => {
  expect(brazil.say(words)).toBe(brazilian);
  expect(portugal.say(words)).toBe(european);
});

it('has the letters that suit both accents', () => {
  expect(brazil.spell('cyrillic-russian', 'cidade')).toBe('сидаджи');
  expect(portugal.spell('cyrillic-serbian', 'mulher')).toBe('муљер');
  expect(brazil.spell('kana-katakana', 'coração')).toBe('コラサウン');
  expect(brazil.spell('devanagari-hindi', 'bom')).toBe('बों');
});

describe('told from other languages', () => {
  it.each(['O gato dorme no sofá e não quer sair de casa.', 'A universidade foi fundada em 1290 pelos estudantes.'])('%s', (sentence) => expect(brazil.detect(sentence)).toEqual(['pt']));
  it('not Spanish', () => expect(brazil.detect('El gato duerme en el sofá y no quiere salir de la casa.')).not.toContain('pt'));
});

it.each([['pt', 'pt-br'], ['pt-BR', 'pt-br'], ['pt-PT', 'pt-pt'], ['pt-AO', 'pt-pt']])('starts with the accent of the region: %s', (region, dialect) => {
  expect(newLanguage('pt', region).variant).toBe(dialect);
});

it('names in Hangul keep their r', () => expect(speakerOf('pt-br').spell('hangul-korean', 'porto')).toBe('포르투'));
