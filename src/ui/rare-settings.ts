import type { ScriptChoice } from '../shared/catalog.ts';
import { DEFAULT_RARE, MOST_RARE } from '../shared/config.ts';
import { make } from './make.ts';

export interface RareTexts {
  title: string;
  hint: string;
  lower: string;
  higher: string;
  /** The value with its unit. */
  points: (value: string) => string;
  label: (script: string) => string;
}

/** How much of the match a script may trade for letters that hardly come up otherwise. */
export function rareSettings(
  script: ScriptChoice, { name, texts, save }: { name: string; texts: RareTexts; save: () => void },
): HTMLElement {
  const input = make('input', {
    type: 'range', className: 'rare', min: '0', max: String(MOST_RARE), step: '0.1',
    value: String(script.rare ?? DEFAULT_RARE), ariaLabel: texts.label(name),
  });
  const value = make('output', {});
  const show = (): void => {
    value.textContent = input.ariaValueText = texts.points(Number(input.value).toLocaleString());
  };
  show();
  input.addEventListener('input', show);
  input.addEventListener('change', () => {
    script.rare = Number(input.value);
    save();
  });
  return make('div', { className: 'slider rare-letters' },
    make('div', { className: 'row' }, make('span', { textContent: texts.title }), value),
    input,
    make('p', { className: 'row hint ends', ariaHidden: 'true' },
      make('span', { textContent: texts.lower }), make('span', { textContent: texts.higher })),
    make('p', { className: 'hint', textContent: texts.hint }));
}
