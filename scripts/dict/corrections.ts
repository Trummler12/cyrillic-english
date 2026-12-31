import { existsSync, readFileSync } from 'node:fs';
import { isPhoneme } from '../../src/engine/phonemes.ts';
import { withStress } from './convert.ts';
import type { Dict } from './sources.ts';

const fileOf = (dialect: string): URL => new URL(`./corrections/${dialect}.tsv`, import.meta.url);

/** What the sources have wrong or lack in a dialect: a word, how it sounds, and where that is from. */
export function correctionsOf(dialect: string): Dict {
  if (!existsSync(fileOf(dialect))) return new Map();
  const lines = readFileSync(fileOf(dialect), 'utf8').split(/\r?\n/).filter((line) => line && !line.startsWith('#'));
  const dict: Dict = new Map();
  for (const line of lines) {
    const [word, ipa] = line.split('\t');
    const all = (ipa ?? '').split('|').map(withStress);
    if (!word || dict.has(word) || !all.every((one) => one.split(' ').every(isPhoneme))) throw new Error(`${dialect}: not a correction: ${line}`);
    dict.set(word, all);
  }
  return dict;
}

/** Puts the corrections of a dialect in place of what the sources have. One that changes nothing any more has to go. */
export function correct(dialect: string, dict: Dict): void {
  const needless: string[] = [];
  for (const [word, all] of correctionsOf(dialect)) {
    if (dict.get(word)?.join('|') === all.join('|')) needless.push(word);
    dict.set(word, all);
  }
  if (needless.length > 0) console.warn(`${dialect}: corrections that the sources have by now: ${needless.join(' ')}`);
}
