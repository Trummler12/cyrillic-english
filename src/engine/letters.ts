import type { Dialect, ScriptVariant } from '../shared/catalog.ts';
import type { Bonuses } from './rarity.ts';
import type { ScriptPack } from './script-pack.ts';
import { createSpeller, type Speller } from './transliterate.ts';

/** What it takes to spell the words of a dialect in a script. Plain data, so that it can be sent to a page. */
export interface Letters {
  pack: ScriptPack;
  bonuses: Bonuses;
}

export interface Spellable {
  speller: Speller;
  bonuses: Bonuses;
}

/**
 * Fetches scripts as they are needed, each only once. Every page would otherwise load all of them. The
 * spellers are kept, because each one remembers how sounds compare, whatever the sliders say.
 */
export function createLetterStore(
  fetchLetters: (variant: ScriptVariant, dialect: Dialect) => Promise<Letters | null>,
): (variant: ScriptVariant, dialect: Dialect) => Promise<Spellable> {
  const asked = new Map<string, Promise<Spellable>>();
  const spellers = new Map<string, Speller>();

  async function load(variant: ScriptVariant, dialect: Dialect): Promise<Spellable> {
    const letters = await fetchLetters(variant, dialect);
    if (!letters) throw new Error(`The script ${variant} did not load`);
    const { pack, bonuses } = letters;
    // Dialects mostly share their letters.
    const key = JSON.stringify(pack);
    let speller = spellers.get(key);
    if (!speller) spellers.set(key, (speller = createSpeller(pack)));
    return { speller, bonuses };
  }

  return (variant, dialect) => {
    const key = `${variant} ${dialect}`;
    let spellable = asked.get(key);
    if (!spellable) {
      asked.set(key, (spellable = load(variant, dialect)));
      // To be asked for again next time.
      spellable.catch(() => asked.delete(key));
    }
    return spellable;
  };
}
