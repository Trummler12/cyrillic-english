import { type Layer, shares } from '../engine/coverage.ts';
import {
  type LanguageChoice, type Matches, defaultMatchOf, matchOf, type ScriptChoice, withMatch,
} from '../shared/catalog.ts';
import { HIGHEST_MATCH, LOWEST_MATCH } from '../shared/config.ts';
import { defaultMark, setSlider } from './default-mark.ts';
import { make } from './make.ts';
import { evenPoint, groupMarks, type Mark } from './marks.ts';
import { onSet } from './slider.ts';

/** How well a script suits each word of a dialect's sample. */
export interface Estimate {
  weights: readonly number[];
  matches: readonly number[];
}

export interface MatchSettingsOptions {
  /** The lists as they are now, without entries this version does not know. */
  languages: () => readonly LanguageChoice[];
  scripts: () => readonly ScriptChoice[];
  matches: Matches;
  save: (matches: Matches) => void;
  estimate: (language: LanguageChoice, script: ScriptChoice) => Promise<Estimate>;
  /** Whether a language is respelled in a script at all. */
  pairs: {
    isOn: (language: LanguageChoice, script: ScriptChoice) => boolean;
    startsOn: (language: LanguageChoice, script: ScriptChoice) => boolean;
    save: (language: LanguageChoice, script: ScriptChoice, on: boolean) => void;
  };
  /** Further settings of a script, if it has any, shown below its sliders; they are told when a minimum changes. */
  more?: (script: ScriptChoice) => { element: HTMLElement; update: (matches: Matches) => void } | null;
  /** With the dialect, as every dialect has a value of its own. */
  languageName: (language: LanguageChoice) => string;
  scriptName: (id: string) => string;
  texts: {
    /** Names the button, which only has an icon: what is behind it, with the current value. */
    button: (script: string, value: string) => string;
    title: string;
    helpMarks: string;
    lower: string;
    higher: string;
    /** Say how far the slider goes. */
    lowest: (value: string) => string;
    highest: (value: string) => string;
    default: (value: string) => string;
    label: (script: string) => string;
    pair: (language: string, script: string) => string;
    evenWith: (name: string) => string;
  };
}

export interface MatchSettings {
  /** The button for the row of a script, and the sliders it unfolds. */
  of: (script: ScriptChoice) => { button: HTMLButtonElement; panel: HTMLElement; onOpen: () => Promise<void> };
  /** The minimum as the slider has it now. */
  minOf: (language: LanguageChoice, script: ScriptChoice) => number;
  /** To be called when a list changed. */
  update: () => void;
}

const atLeast = (value: number | string): string => `≥ ${value} %`;
/** Where a value is on the slider, from 0 to 1. */
const placeOf = (value: number): number => (value - LOWEST_MATCH) / (HIGHEST_MATCH - LOWEST_MATCH);

/**
 * The minimum matches of all scripts. Each has a slider for every language in the list.
 * Marks on a slider show where the script would get as many words as another one does
 * in the same language, or as it gets itself in another language. The former have the colour
 * of the other script.
 */
export function matchSettings(options: MatchSettingsOptions): MatchSettings {
  const { texts, scriptName, languageName } = options;
  let { matches } = options;
  const parts = new Map<string, { update: () => void; showMarks: () => Promise<void> }>();
  const showAllMarks = (): void => {
    for (const { showMarks } of parts.values()) void showMarks();
  };

  /** The scripts that are on, in order, with their minimum for a language. */
  async function layersFor(language: LanguageChoice): Promise<{ scripts: ScriptChoice[]; weights: readonly number[]; layers: Layer[] }> {
    const scripts = options.scripts().filter((script) => script.on && options.pairs.isOn(language, script));
    const estimates = await Promise.all(scripts.map((script) => options.estimate(language, script)));
    return {
      scripts,
      weights: estimates[0]?.weights ?? [],
      layers: estimates.map((estimate, i) => ({
        matches: estimate.matches, min: matchOf(matches, language.variant, scripts[i]!.variant),
      })),
    };
  }

  async function marksFor(script: ScriptChoice, language: LanguageChoice): Promise<Mark[]> {
    if (!script.on || !language.on || !options.pairs.isOn(language, script)) return [];
    const languages = options.languages().filter((other) => other.on && other.id !== language.id && options.pairs.isOn(other, script));
    if (languages.length === 0 && options.scripts().filter(({ on }) => on).length < 2) return [];
    const { scripts, weights, layers } = await layersFor(language);
    const own = scripts.findIndex(({ id }) => id === script.id);
    if (own < 0) return [];
    // Moving this slider also changes what is left for the scripts further down.
    const sharesAt = (min: number): number[] =>
      shares(weights, layers.map((layer, i) => (i === own ? { ...layer, min } : layer)));
    const steps = new Map<number, number[]>();
    for (let min = LOWEST_MATCH; min <= HIGHEST_MATCH; min++) steps.set(min, sharesAt(min));

    const others: (Omit<Mark, 'at'> & { share: (min: number) => number })[] = scripts.flatMap(({ id, tint }, i) => (i === own ? [] : [{
      name: scriptName(id), hue: tint?.strength ? tint.hue : undefined, share: (min: number) => steps.get(min)![i]!,
    }]));
    for (const other of languages) {
      const there = await layersFor(other);
      const share = shares(there.weights, there.layers)[own]!;
      others.push({ name: languageName(other), share: () => share });
    }
    return others.flatMap(({ name, hue, share }) => {
      const at = evenPoint((min) => steps.get(min)![own]!, share, LOWEST_MATCH, HIGHEST_MATCH);
      return at === null ? [] : [{ name, hue, at }];
    });
  }

  function of(script: ScriptChoice): ReturnType<MatchSettings['of']> {
    const name = texts.label(scriptName(script.id));
    const button = make('button', { className: 'settings' });
    const panel = make('div', { className: 'panel' });
    let sliders: { language: LanguageChoice; input: HTMLInputElement; marks: HTMLElement }[] = [];
    let latest = 0;

    const showValue = (): void => {
      const languages = options.languages();
      const values = languages.filter((language) => options.pairs.isOn(language, script)).map(({ variant }) => matchOf(matches, variant, script.variant));
      const [least, most] = [Math.min(...values), Math.max(...values)];
      button.disabled = languages.length === 0;
      const value = values.length === 0 ? '–' : atLeast(least === most ? least : `${least}–${most}`);
      button.title = texts.button(scriptName(script.id), value);
      button.ariaLabel = button.title;
    };

    async function showMarks(): Promise<void> {
      if (panel.hidden || !panel.isConnected) return;
      const turn = ++latest;
      const all = await Promise.all(sliders.map(({ language }) => marksFor(script, language)));
      if (turn !== latest) return;
      sliders.forEach(({ marks, input }, i) => {
        marks.replaceChildren(...groupMarks(all[i]!).map(({ names, at, parts }) => {
          const title = `${at} %: ${texts.evenWith(names.join(', '))}`;
          const mark = make('button', { type: 'button', className: 'mark', title, ariaLabel: title });
          mark.style.setProperty('--at', String(placeOf(at)));
          mark.style.setProperty('--parts', String(parts.length));
          mark.append(...parts.map((hue, i) => {
            const part = make('span', { className: hue === null ? '' : 'tinted' });
            part.style.setProperty('--part', String(i));
            if (hue !== null) part.style.setProperty('--hue', String(hue));
            return part;
          }));
          mark.addEventListener('click', () => setSlider(input, at));
          return mark;
        }));
      });
    }

    function update(): void {
      showValue();
      const languages = options.languages();
      // The button is disabled without a language, so it could not close the panel any more.
      if (languages.length === 0) {
        panel.hidden = true;
        button.setAttribute('aria-expanded', 'false');
      }
      const more = options.more?.(script);
      more?.update(matches);
      sliders = languages.map((language) => {
        const input = make('input', {
          type: 'range', min: String(LOWEST_MATCH), max: String(HIGHEST_MATCH), step: '1',
          value: String(matchOf(matches, language.variant, script.variant)),
          ariaLabel: `${name}, ${languageName(language)}`,
        });
        return { language, input, marks: make('div', { className: 'marks' }) };
      });
      const comparable = Math.max(...[languages, options.scripts()].map((list) => list.filter(({ on }) => on).length)) > 1;
      panel.replaceChildren(
        make('span', { textContent: texts.title }),
        ...sliders.map(({ language, input, marks }) => {
          // A tooltip of the browser would vanish while the slider is dragged.
          const value = make('output', { className: 'value', ariaHidden: 'true' });
          const showChosen = (): void => {
            value.textContent = atLeast(input.value);
            value.style.setProperty('--at', String(placeOf(Number(input.value))));
            input.setAttribute('aria-valuetext', value.textContent);
          };
          showChosen();
          const start = defaultMatchOf(language.variant, script.variant);
          input.addEventListener('input', () => {
            showChosen();
            matches = withMatch(matches, language.variant, script.variant, Number(input.value));
            showValue();
            more?.update(matches);
            showAllMarks();
          });
          onSet(input, () => options.save(matches));
          const box = make('input', {
            type: 'checkbox', checked: options.pairs.isOn(language, script), ariaLabel: texts.pair(languageName(language), scriptName(script.id)),
          });
          const heading = make('div', { className: 'row pair' }, box, make('span', { textContent: languageName(language) }));
          // With one language, the script itself can be switched off instead.
          const needed = languages.length > 1 || !options.pairs.startsOn(language, script) || !box.checked;
          const control = make('div', { className: 'control', inert: !box.checked }, marks, make('div', { className: 'marks' }, value), input,
            defaultMark(input, start, texts.default(atLeast(start))));
          box.addEventListener('change', () => {
            control.inert = !box.checked;
            options.pairs.save(language, script, box.checked);
            showValue();
            more?.update(matches);
            showAllMarks();
          });
          return make('div', { className: 'slider' }, ...(needed ? [heading] : []), control);
        }),
        make('p', { className: 'row hint ends', ariaHidden: 'true' },
          make('span', { textContent: texts.lower, title: texts.lowest(atLeast(LOWEST_MATCH)) }),
          make('span', { textContent: texts.higher, title: texts.highest(atLeast(HIGHEST_MATCH)) })),
        // Also while there is no mark, as nothing should move when one comes or goes.
        ...(comparable ? [make('p', { className: 'hint help on-marks', textContent: texts.helpMarks })] : []),
        ...(more ? [more.element] : []),
      );
      void showMarks();
    }

    update();
    parts.set(script.id, { update, showMarks });
    return { button, panel, onOpen: showMarks };
  }

  return {
    of,
    minOf: (language, script) => matchOf(matches, language.variant, script.variant),
    update: () => {
      const present = new Set(options.scripts().map(({ id }) => id));
      for (const [id, { update }] of parts) {
        if (present.has(id)) update();
        else parts.delete(id);
      }
    },
  };
}
