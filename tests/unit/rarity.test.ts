import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSample, type Sample } from '../../src/engine/coverage.ts';
import { cyrillicRussian } from '../../src/engine/packs/cyrillic-russian.ts';
import { BONUSES, packFor } from '../../src/engine/packs/index.ts';
import { createRareTransliterator, rareExamples, RATED_FROM } from '../../src/engine/rarity.ts';
import { createSpeller, createTransliterator } from '../../src/engine/transliterate.ts';
import { EXAMPLE_WORDS } from '../../src/lang/examples.ts';
import { DEFAULT_RARE, HIGHEST_MATCH, LOWEST_MATCH, MOST_RARE } from '../../src/shared/config.ts';

const plain = createTransliterator(cyrillicRussian);
const speller = createSpeller(cyrillicRussian);
const STEPS = Array.from({ length: 11 }, (_, i) => (i / 10) * MOST_RARE);

it('works out a single spelling where no letter is favoured', () => {
  let made = 0;
  createRareTransliterator((worth) => { made++; return speller(worth); }, { bonuses: {}, strength: DEFAULT_RARE, minMatch: RATED_FROM });
  expect(made).toBe(1);
});

describe.each(['en-us', 'en-gb'] as const)('rare letters in %s', (dialect) => {
  const sample: Sample = parseSample(readFileSync(`public/sample/${dialect}.tsv`, 'utf8'));
  const dictionary = new Map(readFileSync(`public/dict/${dialect}.tsv`, 'utf8').trim().split('\n').map((line) => {
    const [word, ipa] = line.split('\t');
    return [word!, ipa!.split('|')[0]!];
  }));
  const bonuses = BONUSES['cyrillic-russian'][dialect];
  const rare = (strength: number, minMatch = RATED_FROM) =>
    createRareTransliterator(speller, { bonuses, strength, minMatch });
  const share = (letter: string, spell: typeof plain): number =>
    sample.ipa.reduce((sum, ipa, i) => sum + (spell(ipa)!.match >= RATED_FROM / 100 && spell(ipa)!.text.includes(letter) ? sample.weights[i]! : 0), 0);

  it('change nothing at 0', () => {
    const none = rare(0);
    for (const ipa of sample.ipa) expect(none(ipa)).toEqual(plain(ipa));
  });

  it.each([LOWEST_MATCH, RATED_FROM, HIGHEST_MATCH])('never cost a word its place above a minimum of %i', (minMatch) => {
    const most = rare(MOST_RARE, minMatch);
    for (const ipa of sample.ipa) {
      expect(most(ipa)!.match >= minMatch / 100).toBe(plain(ipa)!.match >= minMatch / 100);
    }
  }, 120_000);

  it('come up one after the other without replacing the usual ones', () => {
    expect(share('ц', rare(DEFAULT_RARE))).toBeGreaterThan(share('ц', plain));
    const most = rare(MOST_RARE);
    for (const letter of ['щ', 'ы', 'ц']) expect(share(letter, most)).toBeGreaterThan(share(letter, plain));
    expect(share('ш', most)).toBeGreaterThan(share('щ', most));
    expect(share('и', most)).toBeGreaterThan(share('ы', most));
  });

  it.each([80, RATED_FROM, 90])('never disappear from a word at a higher strength, with a minimum of %i', (minMatch) => {
    const spells = STEPS.map((strength) => rare(strength, minMatch));
    const count = (text: string) => ['щ', 'ы', 'ц', 'ь'].reduce((sum, letter) => sum + text.split(letter).length - 1, 0);
    const lost = sample.ipa.flatMap((ipa) => {
      const texts = spells.map((spell) => spell(ipa)!.text);
      return texts.some((text, i) => i > 0 && count(text) < count(texts[i - 1]!)) ? [texts.join(' ')] : [];
    });
    expect(lost).toEqual([]);
  }, 120_000);

  describe('examples', () => {
    const words = EXAMPLE_WORDS['en']!.map((word) => ({ word, ipa: dictionary.get(word)! }));
    const at = (strength: number, minMatch = RATED_FROM) => rareExamples(words, speller, { bonuses, strength, minMatch });

    it('show the latest change first', () => {
      expect(at(0)).toEqual([]);
      expect(at(0.1).map(({ word }) => word)).toEqual(['shirt']);
      // In British, both come in at the same strength, so that one stands for them.
      expect(at(DEFAULT_RARE)[0]).toEqual(dialect === 'en-gb' ? { word: 'make', text: 'мейк', closest: 'мэйк' } : { word: 'lights', text: 'лайц', closest: 'лайтс' });
      expect(at(MOST_RARE).slice(0, 3).map(({ word }) => word)).toEqual(['city', 'she', 'make']);
    });

    it('leave out words below the minimum', () => {
      expect(at(MOST_RARE, 95).map(({ word }) => word)).not.toContain('city');
    });

    it('cover every step that changes more than a few words', () => {
      const spells = STEPS.map((strength) => rare(strength));
      const total = sample.weights.reduce((sum, weight) => sum + weight);
      for (let i = 1; i < STEPS.length; i++) {
        const changed = sample.ipa.reduce((sum, ipa, k) => (
          sum + (spells[i]!(ipa)!.match >= RATED_FROM / 100 && spells[i]!(ipa)!.text !== spells[i - 1]!(ipa)!.text ? sample.weights[k]! : 0)), 0) / total;
        if (changed > 0.002) expect(at(STEPS[i]!), String(STEPS[i])).not.toEqual(at(STEPS[i - 1]!));
      }
    }, 120_000);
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

describe('a j and an e are one letter in Russian', () => {
  it.each([
    ['jetzt', 'j ˈɛ ts t', 'ецт'], ['neue', 'n ˈɔɪ ɘ', 'ное'], ['jünger', 'j ˈʏ ŋ ɐ', 'юнга'],
  ])('%s', (_word, ipa, expected) => {
    expect(createTransliterator(packFor('cyrillic-russian', 'de-de'))(ipa)!.text).toBe(expected);
  });

  it.each([['Yale', 'j ˈeɪ l', 'ейл'], ['hiatus', 'h aɪ ˈeɪ t ə s', 'хаейтас']])('also before "ey": %s', (_word, ipa, expected) => {
    expect(createTransliterator(packFor('cyrillic-russian', 'en-us'))(ipa)!.text).toBe(expected);
  });

  it.each([['wir', 'виа'], ['mir', 'миа'], ['passiert', 'пасиат'], ['familie', 'фамилья']])('but a whole i stays one with rare letters: %s', (word, expected) => {
    const ipa = readFileSync('public/dict/de-de.tsv', 'utf8').match(new RegExp(`^${word}\\t([^|\\n]+)`, 'm'))![1]!;
    const spell = createRareTransliterator(createSpeller(packFor('cyrillic-russian', 'de-de')), { bonuses: BONUSES['cyrillic-russian']['de-de'], strength: DEFAULT_RARE, minMatch: 83 });
    expect(spell(ipa)!.text).toBe(expected);
  });

  it.each((['en-us', 'en-gb', 'de-de'] as const).flatMap((dialect) => [[dialect, 0], [dialect, DEFAULT_RARE]] as const))('in all words of %s, with rare letters at %d', (dialect, strength) => {
    const { ipa } = parseSample(readFileSync(`public/sample/${dialect}.tsv`, 'utf8'));
    const spell = createRareTransliterator(createSpeller(packFor('cyrillic-russian', dialect)), { bonuses: BONUSES['cyrillic-russian'][dialect], strength, minMatch: RATED_FROM });
    expect(ipa.map((one) => spell(one)?.text ?? '').filter((text) => /й[эю]/u.test(text))).toEqual([]);
  });
});
