// The languages and scripts of the popup, with more on offer than the extension has so far.
import { matchesOf, parseSample } from '../../src/engine/coverage.ts';
import { cyrillicRussian } from '../../src/engine/packs/cyrillic-russian.ts';
import type { Grapheme } from '../../src/engine/script-pack.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';
import { known, type LanguageChoice, lookalikeOf, type Matches, type ScriptChoice } from '../../src/shared/catalog.ts';
import { Arranging, showChoices } from '../../src/ui/choices.ts';
import { make } from '../../src/ui/make.ts';
import { type Estimate, matchSettings } from '../../src/ui/match-settings.ts';
import { huesOf, tintSettings } from '../../src/ui/tint-settings.ts';
import { greek, hiragana } from './trial-packs.ts';

declare global {
  interface Window {
    /** Samples by dialect. */
    showSettings: (samples: Record<string, string>, matches: Matches) => void;
    state: { languages: LanguageChoice[]; scripts: ScriptChoice[]; matches: Matches; off: string[] };
  }
}

const GRAPHEMES: Record<string, Grapheme[]> = { russian: cyrillicRussian.graphemes, modern: greek, hiragana, 'greek-modern': greek };
const LANGUAGES: Record<string, readonly string[]> = { English: ['en-us', 'en-gb'], Scots: ['en-gb'], Welsh: ['en-gb'] };
// The second variant of Cyrillic stands for one that starts with a minimum of its own.
const SCRIPTS: Record<string, readonly string[]> = { Cyrillic: ['russian', 'greek-modern'], Greek: ['modern'], Kana: ['hiragana'], Coptic: [], Hangul: [] };
const LOOKALIKES = [
  { scripts: ['Greek', 'Cyrillic'], degree: 'some' }, { scripts: ['Greek', 'Coptic'], degree: 'close' },
] as const;

window.showSettings = (samples, matches) => {
  const entry = (id: string, variant: string) => ({ id, on: true, variant }) as never;
  window.state = {
    languages: [entry('English', 'en-us')],
    scripts: [entry('Cyrillic', 'russian'), entry('Greek', 'modern'), entry('Kana', 'hiragana')],
    matches,
    off: [],
  };
  const { state } = window;
  const estimates = new Map<string, Promise<Estimate>>();
  const match = matchSettings({
    languages: () => known(state.languages, LANGUAGES),
    scripts: () => known(state.scripts, SCRIPTS),
    matches,
    save: (next) => (state.matches = next),
    pairs: {
      isOn: (language, script) => !state.off.includes(`${language.id}/${script.id}`),
      // Scots stands for a language that is written in Greek letters.
      startsOn: (language, script) => `${language.id}/${script.id}` !== 'Scots/Greek',
      save: (language, script, on) => {
        const id = `${language.id}/${script.id}`;
        state.off = on ? state.off.filter((other) => other !== id) : [...state.off, id];
      },
    },
    estimate: ({ variant: dialect }, { variant }) => {
      const key = `${dialect}/${variant}`;
      if (!estimates.has(key)) {
        const sample = parseSample(samples[dialect]!);
        // The scripts of these tests are only told apart by their letters.
        const pack = { ...cyrillicRussian, follows: [], graphemes: GRAPHEMES[variant]! };
        estimates.set(key, Promise.resolve({ weights: sample.weights, matches: matchesOf(sample, createTransliterator(pack)) }));
      }
      return estimates.get(key)!;
    },
    languageName: ({ id, variant }) => `${id} (${variant})`,
    scriptName: (id) => id,
    texts: {
      button: (name, value) => `Settings for ${name}: ${value}`,
      title: 'Phonetic match at least', helpMarks: 'The triangle', lower: 'more words', higher: 'closer sounds',
      lowest: (value) => `Minimum: ${value}`, highest: (value) => `Maximum: ${value}`, default: (value) => `Default: ${value}`,
      label: (name) => `Match for ${name}`, evenWith: (name) => `as many as ${name}`, pair: (language, script) => `${language} in ${script}`,
    },
  });
  const texts = {
    help: 'What this is for',
    add: '+ Add', none: 'none', more: 'show more', less: 'show less', colors: 'Colors',
    remove: (n: string) => `remove ${n}`, variantOf: (n: string) => `variant of ${n}`, looksLike: (n: string) => `looks like ${n}`,
  };
  const section = (id: string): HTMLElement => {
    const root = make('section', { id });
    document.body.append(root);
    return root;
  };
  const arrange = { together: new Arranging(), up: (n: string) => `move ${n} up`, down: (n: string) => `move ${n} down` };
  showChoices<LanguageChoice>(section('languages'), {
    entries: state.languages, catalog: LANGUAGES, nameOf: (id) => id, variantName: (v) => v, texts,
    create: (id) => ({ id, on: true, variant: LANGUAGES[id]![0] as never }),
    save: (entries) => { state.languages = entries; match.update(); },
    arrange,
  });
  showChoices<ScriptChoice>(section('scripts'), {
    entries: state.scripts, catalog: SCRIPTS, nameOf: (id) => id, variantName: (v) => v, texts,
    create: (id) => ({ id, on: true, variant: SCRIPTS[id]![0] as never }),
    save: (entries) => { state.scripts = entries; match.update(); },
    settings: match.of,
    colors: (script, save) => tintSettings(script, huesOf(state.scripts)[state.scripts.indexOf(script)]!, {
      name: script.id, example: 'абв', save, texts: { hue: 'Hue', strength: 'Strength', help: 'What it is for', label: (s, n) => `${s} for ${n}` },
    }),
    lookalike: (id, present) => lookalikeOf(id, present, LOOKALIKES),
    arrange: { ...arrange, main: { button: 'Rearrange', hint: 'The topmost one wins.' } },
  });
};
