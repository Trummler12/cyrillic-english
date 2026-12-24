import type { ScriptChoice, Tint } from '../shared/catalog.ts';
import { make } from './make.ts';

/** Above this, the page's own colour would hardly count any more. */
const STRONGEST = 60;
/** What a new colour starts with, so that choosing one shows at once. */
const VISIBLE = 35;

export interface TintTexts {
  hue: string;
  strength: string;
  label: (setting: string, script: string) => string;
}

/** The hue and strength of a script's colour shift, with a few of its letters as an example. */
export function tintSettings(
  script: ScriptChoice, at: number, { name, example, texts, save }: { name: string; example: string; texts: TintTexts; save: () => void },
): HTMLElement {
  // Steps of the golden angle keep the suggestions apart, however many there are.
  const tint: Tint = { ...(script.tint ?? { hue: Math.round(30 + at * 137.5) % 360, strength: 0 }) };
  const sample = make('span', { className: 'example', lang: 'und', textContent: example });
  const slider = (kind: 'hue' | 'strength', max: number): HTMLInputElement => {
    const input = make('input', {
      type: 'range', className: kind, min: '0', max: String(max), step: kind === 'hue' ? '5' : '1', ariaLabel: texts.label(texts[kind], name),
    });
    input.addEventListener('input', () => {
      tint[kind] = Number(input.value);
      if (kind === 'hue' && tint.strength === 0) tint.strength = VISIBLE;
      show();
    });
    input.addEventListener('change', () => {
      script.tint = { ...tint };
      save();
    });
    return input;
  };
  const hue = slider('hue', 355);
  const strength = slider('strength', STRONGEST);
  const panel = make('div', { className: 'panel tint' },
    make('span', { textContent: texts.hue }), hue,
    make('span', { textContent: texts.strength }), strength, sample);
  function show(): void {
    hue.value = String(tint.hue);
    strength.value = String(tint.strength);
    panel.style.setProperty('--hue', String(tint.hue));
    panel.style.setProperty('--strength', `${tint.strength}%`);
  }
  show();
  return panel;
}
