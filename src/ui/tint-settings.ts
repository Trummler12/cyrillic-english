import { type LanguageChoice, type ScriptChoice, sharesLetters, startsPaired, type Tint } from '../shared/catalog.ts';
import { DARK_TEXT_BOOST, STRONGEST_TINT, SUGGESTED_TINT } from '../shared/config.ts';
import { make } from './make.ts';
import { onSet } from './slider.ts';

/** Hues closer than this are hard to tell apart. */
const DISTINCT = 40;
const GOLDEN_ANGLE = 137.5;

/** The hue of every script: the chosen one, or a suggestion that keeps away from all others. */
export function huesOf(scripts: readonly ScriptChoice[]): number[] {
  const taken = scripts.flatMap(({ tint }) => (tint ? [tint.hue] : []));
  let step = 0;
  return scripts.map(({ tint }) => {
    if (tint) return tint.hue;
    let hue = 0;
    // With many scripts there is no room for that distance, so it shrinks with the tries.
    for (let tries = 0; ; tries++) {
      hue = Math.round((30 + step++ * GOLDEN_ANGLE) / 5) * 5 % 360;
      const distance = Math.min(...taken.map((other) => Math.min(Math.abs(hue - other), 360 - Math.abs(hue - other))));
      if (distance >= DISTINCT - 3 * tries) break;
    }
    taken.push(hue);
    return hue;
  });
}

/** Whether respelled words stand in the same letters as those around them. */
export const looksLikePage = (script: ScriptChoice, languages: readonly LanguageChoice[]): boolean =>
  languages.some(({ id, on }) => on && sharesLetters(id, script) && startsPaired(id, script));

export interface TintTexts {
  hue: string;
  strength: string;
  help: string;
  label: (setting: string, script: string) => string;
}

/** The hue and strength of a script's colour shift, with a few of its letters as an example. */
export function tintSettings(
  script: ScriptChoice, suggested: number, { name, example, texts, save }: { name: string; example: string; texts: TintTexts; save: () => void },
): HTMLElement {
  const tint: Tint = { ...(script.tint ?? { hue: suggested, strength: 0 }) };
  const sample = make('span', { className: 'example', lang: 'und', textContent: example });
  const slider = (kind: 'hue' | 'strength', max: number): HTMLInputElement => {
    const input = make('input', {
      type: 'range', className: kind, min: '0', max: String(max), step: kind === 'hue' ? '5' : '1', ariaLabel: texts.label(texts[kind], name),
    });
    input.addEventListener('input', () => {
      tint[kind] = Number(input.value);
      if (kind === 'hue' && tint.strength === 0) tint.strength = SUGGESTED_TINT;
      show();
    });
    onSet(input, () => {
      script.tint = { ...tint };
      save();
    });
    return input;
  };
  const hue = slider('hue', 355);
  const strength = slider('strength', STRONGEST_TINT);
  const panel = make('div', { className: 'panel tint' },
    make('span', { textContent: texts.hue }), hue,
    make('span', { textContent: texts.strength }), strength, sample,
    make('p', { className: 'hint help on-colors', textContent: texts.help }));
  panel.style.setProperty('--boost', String(DARK_TEXT_BOOST));
  function show(): void {
    hue.value = String(tint.hue);
    strength.value = String(tint.strength);
    panel.style.setProperty('--hue', String(tint.hue));
    panel.style.setProperty('--strength', `${tint.strength}%`);
  }
  show();
  return panel;
}
