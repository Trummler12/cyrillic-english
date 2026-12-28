import { expect, it } from 'vitest';
import { levelsOf, matchesIn, parseLevels } from '../../src/engine/levels.ts';
import { HIGHEST_MATCH, LOWEST_MATCH } from '../../src/shared/config.ts';

it('levels take the same words as the matches at any minimum of the slider', () => {
  const matches = [0, 0.6999, 0.7, 0.7001, 0.8499999, 0.85, 0.57 + 0.3, 0.9499, 0.95, 1];
  const read = matchesIn(levelsOf(matches));
  for (let min = LOWEST_MATCH; min <= HIGHEST_MATCH; min++) {
    expect(read.map((match) => match >= min / 100), String(min)).toEqual(matches.map((match) => match >= min / 100));
  }
});

it('levels are read by dialect', () => {
  expect([...parseLevels('en-us\tAZ.\nde-de\tBCD\n')]).toEqual([['en-us', 'AZ.'], ['de-de', 'BCD']]);
});
