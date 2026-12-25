import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSample, type Sample } from '../../src/engine/coverage.ts';
import { cyrillicRussian } from '../../src/engine/packs/cyrillic-russian.ts';
import { BONUSES } from '../../src/engine/packs/index.ts';
import { bonusesFor, worthOf } from '../../src/engine/rarity.ts';
import { createRareTransliterator, createSpeller, createTransliterator } from '../../src/engine/transliterate.ts';
import { DEFAULT_MATCH, DEFAULT_RARE, HIGHEST_MATCH, LOWEST_MATCH, MOST_RARE } from '../../src/shared/config.ts';

const plain = createTransliterator(cyrillicRussian);
const speller = createSpeller(cyrillicRussian);
const STEPS = Array.from({ length: 11 }, (_, i) => (i / 10) * MOST_RARE);

describe.each(['en-us', 'en-gb'] as const)('rare letters in %s', (dialect) => {
  const sample: Sample = parseSample(readFileSync(`public/sample/${dialect}.tsv`, 'utf8'));
  const dictionary = new Map(readFileSync(`public/dict/${dialect}.tsv`, 'utf8').trim().split('\n').map((line) => {
    const [word, ipa] = line.split('\t');
    return [word!, ipa!.split('|')[0]!];
  }));
  const bonuses = BONUSES[`${dialect}/cyrillic-russian`];
  const rare = (strength: number, minMatch = DEFAULT_MATCH) =>
    createRareTransliterator(speller, { worth: worthOf(bonuses, strength), minMatch });
  const share = (letter: string, spell: typeof plain): number =>
    sample.ipa.reduce((sum, ipa, i) => sum + (spell(ipa)!.match >= DEFAULT_MATCH / 100 && spell(ipa)!.text.includes(letter) ? sample.weights[i]! : 0), 0);

  // If this fails, `npm run build:rarity` is due.
  it('are rated by the current sounds and words', () => {
    expect(bonuses).toEqual(bonusesFor(sample, cyrillicRussian, DEFAULT_MATCH));
  }, 20_000);

  it('change nothing at 0', () => {
    const none = rare(0);
    for (const ipa of sample.ipa) expect(none(ipa)).toEqual(plain(ipa));
  });

  it.each([LOWEST_MATCH, DEFAULT_MATCH, HIGHEST_MATCH])('never cost a word its place above a minimum of %i', (minMatch) => {
    const most = rare(MOST_RARE, minMatch);
    for (const ipa of sample.ipa) {
      expect(most(ipa)!.match >= minMatch / 100).toBe(plain(ipa)!.match >= minMatch / 100);
    }
  });

  it('come up one after the other without replacing the usual ones', () => {
    expect(share('ц', rare(DEFAULT_RARE))).toBeGreaterThan(share('ц', plain));
    const most = rare(MOST_RARE);
    for (const letter of ['щ', 'ы', 'ц']) expect(share(letter, most)).toBeGreaterThan(share(letter, plain));
    expect(share('ш', most)).toBeGreaterThan(share('щ', most));
    expect(share('и', most)).toBeGreaterThan(share('ы', most));
  });

  it.each([['make', 'making'], ['say', 'saying'], ['train', 'training'], ['ship', 'ships'], ['show', 'shows']])(
    'are the same in "%s" and "%s" at any strength', (base, form) => {
      for (const strength of STEPS) {
        const spell = rare(strength);
        const [short, long] = [base, form].map((word) => spell(dictionary.get(word)!)!.text);
        expect(long!.startsWith(short!), `${short} ${long} at ${strength}`).toBe(true);
      }
    },
  );

  it('leave short words alone that would turn into other Russian ones at the default', () => {
    const spell = rare(DEFAULT_RARE);
    expect(['she', 'ship', 'show'].map((word) => spell(dictionary.get(word)!)!.text)).toEqual(['ши', 'шип', 'шоу']);
  });
});
