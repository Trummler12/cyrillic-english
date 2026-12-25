import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSample, type Sample } from '../../src/engine/coverage.ts';
import { cyrillicRussian } from '../../src/engine/packs/cyrillic-russian.ts';
import { BONUSES } from '../../src/engine/packs/index.ts';
import { bonusesFor } from '../../src/engine/rarity.ts';
import { createRareTransliterator, createSpeller, createTransliterator } from '../../src/engine/transliterate.ts';
import { DEFAULT_MATCH, MOST_RARE } from '../../src/shared/config.ts';

const plain = createTransliterator(cyrillicRussian);
const near = createSpeller(cyrillicRussian, MOST_RARE);

describe.each(['en-us', 'en-gb'] as const)('rare letters in %s', (dialect) => {
  const sample: Sample = parseSample(readFileSync(`public/sample/${dialect}.tsv`, 'utf8'));
  const bonuses = BONUSES[`${dialect}/cyrillic-russian`];
  const rare = (strength: number) => createRareTransliterator(near, { bonuses, strength, minMatch: DEFAULT_MATCH });

  // If this fails, `npm run build:rarity` is due.
  it('are rated by the current sounds and words', () => {
    expect(bonuses).toEqual(bonusesFor(sample, cyrillicRussian, DEFAULT_MATCH));
  });

  it('change nothing at 0', () => {
    const none = rare(0);
    for (const ipa of sample.ipa) expect(none(ipa)).toEqual(plain(ipa));
  });

  it('cost a word no more than allowed, and never its place above the minimum', () => {
    const most = rare(MOST_RARE);
    for (const ipa of sample.ipa) {
      const [before, after] = [plain(ipa)!.match, most(ipa)!.match];
      expect(before - after).toBeLessThanOrEqual(MOST_RARE / 100 + 1e-6);
      expect(after >= DEFAULT_MATCH / 100).toBe(before >= DEFAULT_MATCH / 100);
    }
  });

  it('are chosen the same, however far the list of spellings goes', () => {
    const own = createRareTransliterator(createSpeller(cyrillicRussian, 0.5), { bonuses, strength: 0.5, minMatch: DEFAULT_MATCH });
    const shared = rare(0.5);
    for (const ipa of sample.ipa) expect(shared(ipa)).toEqual(own(ipa));
  });

  it('come up more often without replacing the usual ones', () => {
    const most = rare(MOST_RARE);
    const count = (letter: string, spell: typeof plain): number =>
      sample.ipa.reduce((sum, ipa, i) => sum + (spell(ipa)!.match >= 0.85 && spell(ipa)!.text.includes(letter) ? sample.weights[i]! : 0), 0);
    for (const letter of ['щ', 'ы', 'ц']) expect(count(letter, most)).toBeGreaterThan(count(letter, plain));
    expect(count('ш', most)).toBeGreaterThan(count('щ', most));
  });
});
