// What is spelled in a certain way everywhere, and words that the rules alone read wrong.
import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const { say, spell } = speakerOf('fr-fr');

it('a plural sounds like its singular', () => {
  expect(say('policiers dangers campings')).toBe('pɔlisjˈe dɑ̃ʒˈe kɑ̃pˈiŋ');
  // Not the plural of "parlai".
  expect(say('parlais')).toBe('paʁlˈɛ');
});

it('abbreviations and short words are read as a whole', () => {
  expect(say('mme mlle dr sent')).toBe('madˈam madmwazˈɛl dɔktˈœʁ sˈɑ̃');
  expect(say('cd jean mexicaine prendre')).toBe('- ʒˈɑ̃ mɛksikˈɛn pʁˈɑ̃dʁ');
});

it('"le" is not "la", and the schwa is spelled as in names', () => {
  expect(spell('cyrillic-russian', 'le la de petit venir')).toBe('ле ла де пети венир');
  expect(spell('cyrillic-ukrainian', 'petit venir')).toBe('петі венір');
  expect(spell('cyrillic-bulgarian', 'le la de')).toBe('льо ла дьо');
});

it('"oi" is spelled as in loanwords', () => {
  expect(spell('kana-katakana', 'trois croissant moi')).toBe('トロワ クロワサン モワ');
  expect(spell('hangul-korean', 'trois croissant')).toBe('트루아 크루아상');
});
