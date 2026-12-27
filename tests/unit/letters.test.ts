import { describe, expect, it, vi } from 'vitest';
import { createLetterStore, type Letters } from '../../src/engine/letters.ts';
import { BONUSES, packFor, PACKS } from '../../src/engine/packs/index.ts';
import type { Dialect, ScriptVariant } from '../../src/shared/catalog.ts';

const lettersFor = (variant: ScriptVariant, dialect: Dialect): Letters => ({ pack: packFor(variant, dialect), bonuses: BONUSES[variant][dialect] });

describe('the scripts for a page', () => {
  // Chrome sends messages as JSON, which leaves out functions and anything else that is not plain data.
  it.each(Object.keys(PACKS) as ScriptVariant[])('%s arrives as it was sent', (variant) => {
    for (const dialect of ['en-us', 'en-gb', 'de-de'] as const) {
      const sent = lettersFor(variant, dialect);
      expect(JSON.parse(JSON.stringify(sent))).toEqual(sent);
    }
  });

  it('are asked for once, and share a speller where the letters are the same', async () => {
    const ask = vi.fn(async (variant: ScriptVariant, dialect: Dialect) => JSON.parse(JSON.stringify(lettersFor(variant, dialect))) as Letters);
    const lettersOf = createLetterStore(ask);
    const [first, again, british] = await Promise.all([lettersOf('greek-modern', 'en-us'), lettersOf('greek-modern', 'en-us'), lettersOf('greek-modern', 'en-gb')]);
    expect(ask).toHaveBeenCalledTimes(2);
    expect(again).toBe(first);
    expect(british!.speller).toBe(first!.speller);
  });

  it('are asked for again if that failed', async () => {
    const ask = vi.fn<() => Promise<Letters | null>>().mockRejectedValueOnce(new Error('No answer')).mockResolvedValueOnce(null)
      .mockResolvedValue(lettersFor('cyrillic-russian', 'en-us'));
    const lettersOf = createLetterStore(ask);
    await expect(lettersOf('cyrillic-russian', 'en-us')).rejects.toThrow('No answer');
    await expect(lettersOf('cyrillic-russian', 'en-us')).rejects.toThrow('did not load');
    expect((await lettersOf('cyrillic-russian', 'en-us')).speller()('b ˈæ ŋ k')!.text).toBe('бэнк');
  });
});
