import type { Example } from '../engine/rarity.ts';
import type { Matches, ScriptChoice } from '../shared/catalog.ts';
import { DEFAULT_RARE, MOST_RARE, RARE_EXAMPLES, RARE_STEP } from '../shared/config.ts';
import { defaultMark } from './default-mark.ts';
import { make } from './make.ts';
import { onSet } from './slider.ts';

export interface RareTexts {
  title: string;
  help: string;
  /** Shown when no letter is favoured. */
  none: string;
  /** Shown when no example changes. */
  unchanged: string;
  lower: string;
  higher: string;
  /** Explains the mark at the value the slider starts with. */
  default: string;
  label: (script: string) => string;
  example: (example: Example) => string;
}

export interface RareOptions {
  name: string;
  texts: RareTexts;
  save: () => void;
  /** Null while no language in use has letters to favour. */
  examples: (strength: number, matches: Matches) => Promise<Example[] | null>;
}

/**
 * How much a script favours letters that hardly come up otherwise. The number would mean
 * nothing to anyone, so examples below the slider show what it does.
 */
export function rareSettings(
  script: ScriptChoice, { name, texts, save, examples }: RareOptions,
): { element: HTMLElement; update: (matches: Matches) => void } {
  const input = make('input', {
    type: 'range', className: 'rare', min: '0', max: String(MOST_RARE), step: String(RARE_STEP),
    value: String(script.rare ?? DEFAULT_RARE), ariaLabel: texts.label(name),
  });
  const list = make('div', { className: 'hint examples', id: `examples-${script.id}` });
  list.style.setProperty('--lines', String(RARE_EXAMPLES));
  input.setAttribute('aria-describedby', list.id);

  let current: Matches = {};
  let latest = 0;
  async function show(): Promise<void> {
    const turn = ++latest;
    const strength = Number(input.value);
    const found = await examples(strength, current);
    if (turn !== latest) return;
    element.inert = found === null;
    const lines = found === null ? [] : strength === 0 ? [texts.none] : found.length === 0 ? [texts.unchanged] : found.slice(0, RARE_EXAMPLES).map(texts.example);
    list.replaceChildren(...lines.map((textContent) => make('div', { textContent })));
  }
  input.addEventListener('input', () => void show());
  onSet(input, () => {
    script.rare = Number(input.value);
    save();
  });
  const element = make('div', { className: 'slider rare-letters' },
    make('span', { textContent: texts.title }),
    make('p', { className: 'hint help on-rare', textContent: texts.help }),
    input,
    defaultMark(input, DEFAULT_RARE, texts.default),
    make('p', { className: 'row hint ends', ariaHidden: 'true' },
      make('span', { textContent: texts.lower }), make('span', { textContent: texts.higher })),
    list);
  return {
    element,
    update: (matches) => {
      current = matches;
      void show();
    },
  };
}
