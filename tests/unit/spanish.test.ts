import { describe, expect, it } from 'vitest';
import { newLanguage } from '../../src/shared/catalog.ts';
import { speakerOf } from './speaker.ts';

const spain = speakerOf('es-es');
const america = speakerOf('es-419');

it.each([['es-es', spain], ['es-419', america]] as const)('every entry of %s works', (_, { faulty }) => expect(faulty()).toEqual([]));

it.each([
  ['zapato cielo gracias', 'θapˈato θjˈelo ɡɾˈaθjas', 'sapˈato sjˈelo ɡɾˈasjas'],
  // Both leave ll and y the same, and h silent.
  ['llegar yo hoy hombre', 'jeɡˈaɾ jˈo ˈoj ˈombɾe', 'jeɡˈaɾ jˈo ˈoj ˈombɾe'],
  ['niño perro pero', 'nˈiɲo pˈero pˈeɾo', 'nˈiɲo pˈero pˈeɾo'],
  // The u of "que" and "guerra" is silent, but not the one of "agua" and "vergüenza".
  ['queso guerra agua vergüenza', 'kˈeso ɡˈera ˈaɡwa beɾɡwˈenθa', 'kˈeso ɡˈera ˈaɡwa beɾɡwˈensa'],
  // Written as it is meant, not as it blurs in fast speech.
  ['examen doctor verdad técnica', 'eksˈamen doktˈoɾ beɾdˈad tˈeknika', 'eksˈamen doktˈoɾ beɾdˈad tˈeknika'],
])('%s', (words, european, american) => {
  expect(spain.say(words)).toBe(european);
  expect(america.say(words)).toBe(american);
});

it('is spelled as names and loanwords from Spanish are', () => {
  for (const { spell } of [spain, america]) {
    expect(spell('cyrillic-russian', 'señor zapato')).toBe('сеньор сапато');
    expect(spell('cyrillic-serbian', 'niño señor')).toBe('нињо сењор');
    expect(spell('cyrillic-bulgarian', 'señor')).toBe('сеньор');
    expect(spell('hangul-korean', 'niño bueno')).toBe('니뇨 부에노');
  }
  // Greek has a letter for the z of Spain.
  expect(spain.spell('greek-modern', 'zapato')).toBe('θαπάτο');
  expect(america.spell('greek-modern', 'zapato')).toBe('σαπάτο');
});

describe('told from other languages', () => {
  it.each(['El gato duerme en el sofá y no quiere salir de la casa.', '¿Dónde está la biblioteca?'])('%s', (sentence) => expect(spain.detect(sentence)).toEqual(['es']));
  it('not Italian', () => expect(spain.detect('Il gatto dorme sul divano e non vuole uscire dalla casa.')).not.toContain('es'));
});

it.each([['es', 'es-es'], ['es-ES', 'es-es'], ['es-MX', 'es-419'], ['es-419', 'es-419'], ['de-CH', 'es-es']])('starts with the accent of the region: %s', (region, dialect) => {
  expect(JSON.stringify(newLanguage('es', region))).toContain(`"${dialect}"`);
});
