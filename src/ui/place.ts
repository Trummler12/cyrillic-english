import { type Layer, shares } from '../engine/coverage.ts';
import type { LanguageChoice, ScriptChoice } from '../shared/catalog.ts';
import type { Estimate } from './match-settings.ts';

/**
 * How much more of all words, from 0 to 1, the one that gets less has to get before a new script goes above another
 * one. Most scripts suit much the same words, so that their order only says which one gets nearly all.
 */
const WORTHWHILE = 0.1;

export interface PlaceOptions {
  languages: readonly LanguageChoice[];
  /** From the topmost one down. */
  scripts: readonly ScriptChoice[];
  estimate: (language: LanguageChoice, script: ScriptChoice) => Promise<Estimate>;
  minOf: (language: LanguageChoice, script: ScriptChoice) => number;
  isPaired: (language: LanguageChoice, script: ScriptChoice) => boolean;
}

/**
 * The script that a new one should go above, or null for the end of the list, where new ones usually go. A script that
 * suits few words, such as kana, would hardly get any below another one. Above it, both get some, though the other one
 * may well be left with the smaller share.
 */
export async function placeAbove(added: ScriptChoice, { languages, scripts, estimate, minOf, isPaired }: PlaceOptions): Promise<ScriptChoice | null> {
  const on = languages.filter((language) => language.on);
  const layerOf = async (language: LanguageChoice, script: ScriptChoice): Promise<Layer & Estimate> => (
    { ...await estimate(language, script), min: isPaired(language, script) ? minOf(language, script) : Infinity });

  /** Of two scripts in this order, the share that the one with fewer words gets, on average over the languages. */
  const smaller = async (order: readonly ScriptChoice[]): Promise<number> => {
    const all = await Promise.all(on.map(async (language) => {
      const layers = await Promise.all(order.map((script) => layerOf(language, script)));
      return shares(layers[0]!.weights, layers);
    }));
    return Math.min(...order.map((_, i) => all.reduce((sum, each) => sum + each[i]!, 0) / on.length));
  };

  if (on.length === 0) return null;
  for (const other of scripts) {
    if (other.on && await smaller([added, other]) - await smaller([other, added]) >= WORTHWHILE) return other;
  }
  return null;
}
