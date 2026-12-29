import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const central = speakerOf('ca-es');
const valencian = speakerOf('ca-valencia');

it('every entry works', () => expect([central.faulty(), valencian.faulty()]).toEqual([[], []]));

it.each([
  // Without the stress, an "a" and an "e" are a schwa in the centre, and an "o" is a u.
  ['cotxe home problema', 'kˈotʃə ˈɔmə pɾublˈɛmə', 'kˈotʃe ˈɔme pɾoblˈema'],
  // A last r is only heard in Valencia, and so is the t of "-nt".
  ['parlar carrer molt sant', 'pərlˈa kərˈe mˈol sˈan', 'paɾlˈaɾ karˈeɾ mˈolt sˈant'],
  // The v and the j have a sound of their own there.
  ['vida jove caixa', 'bˈidə ʒˈobə kˈaʃə', 'vˈida dʒˈove kˈajʃa'],
  // Neither the name of the letter o nor what is only said in passing.
  ['ho part', 'u pˈart', 'o pˈaɾt'],
  // Words that carry no stress.
  ['que de la', 'kə də lə', 'kˈe dˈe lˈa'],
  // An apostrophe joins two words, which no dictionary lists as one.
  ["l'aigua d'any", 'lˈajɡwə dˈaɲ', 'lˈajɡwa dˈaɲ'],
])('%s', (words, inCentral, inValencian) => {
  expect(central.say(words)).toBe(inCentral);
  expect(valencian.say(words)).toBe(inValencian);
});

it('stresses forms by the spelling, whatever their base word is like', () => {
  expect(central.say('perduda públicament família aldea')).toBe('pərdˈudə pˌubːlikəmˈen fəmˈiliə əldˈeə');
  expect(valencian.say('cantarem dolenta')).toBe('kantaɾˈem dolˈenta');
});

it('is told from its neighbours', () => {
  expect(central.detect('El gat dorm al sofà i no vol sortir de casa.')).toEqual(['ca']);
  expect(central.detect("Aquest és un llibre molt bo, però no tinc temps.")).toEqual(['ca']);
  expect(central.detect('El gato duerme en el sofá y no quiere salir de casa.')).toEqual(['es']);
  expect(central.detect('O gato dorme no sofá e não quer sair de casa.')).toEqual(['pt']);
  expect(central.detect('Le chat dort sur le canapé et ne veut pas sortir de la maison.')).toEqual(['fr']);
});
