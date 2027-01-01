// Serbian Cyrillic is the other alphabet of the same language, so each Latin letter has exactly one there.
import { expect, it } from 'vitest';
import { correctionsOf } from '../../scripts/dict/corrections.ts';
import { packFor } from '../../src/engine/packs/index.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';
import { speakerOf } from './speaker.ts';

const { dictionary, spell } = speakerOf('hr-hr');

const PAIRS: Readonly<Record<string, string>> = {
  lj: 'љ', nj: 'њ', dž: 'џ', a: 'а', b: 'б', c: 'ц', č: 'ч', ć: 'ћ', d: 'д', đ: 'ђ', e: 'е', f: 'ф', g: 'г', h: 'х', i: 'и', j: 'ј', k: 'к',
  l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', r: 'р', s: 'с', š: 'ш', t: 'т', u: 'у', v: 'в', z: 'з', ž: 'ж',
};

it('keeps љ and њ before an и, and the order of и and ј', () => {
  expect(spell('cyrillic-serbian', 'njih knjiga prijatelji policijski')).toBe('њих књига пријатељи полицијски');
  expect(spell('cyrillic-serbian', 'iako priuštiti')).toBe('иако приуштити');
  // Two letters each for two sounds.
  expect(spell('cyrillic-serbian', 'injekcija nadživjeti')).toBe('инјекција надживјети');
});

it('spells nearly every word letter by letter', () => {
  const spellIpa = createTransliterator(packFor('cyrillic-serbian', 'hr-hr'));
  // Foreign names keep their spelling, such as "Kinshasa".
  const foreign = correctionsOf('hr-hr');
  const other = [...dictionary].filter(([word, ipa]) => !foreign.has(word) && spellIpa(ipa)!.text !== word.replaceAll(/lj|nj|dž|./gu, (one) => PAIRS[one] ?? one));
  expect(other.length).toBeLessThan(50);
  // All 150,000 words, which takes long while other tests run.
}, 120_000);

it('has the same order in words from other languages', () => {
  expect(speakerOf('ru-ru').spell('cyrillic-serbian', 'крайней')).toBe('крајнеј');
});

it('keeps a letter that is there three times', () => expect(spell('cyrillic-serbian', 'sssr')).toBe('ссср'));

it('knows everyday words by their endings', () => expect(['tome', 'htio', 'vjerujete', 'djeteta', 'kontrolirati', 'dalmacija'].filter((word) => !dictionary.has(word))).toEqual([]));
