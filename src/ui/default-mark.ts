import { make } from './make.ts';

/** Moves a slider as if the user had done it. */
export function setSlider(input: HTMLInputElement, value: number): void {
  input.value = String(value);
  input.dispatchEvent(new Event('input'));
  input.dispatchEvent(new Event('change'));
  input.focus();
}

/** A small line at the value a slider starts with, which sets it back to that. Goes right after the slider. */
export function defaultMark(input: HTMLInputElement, value: number, title: string): HTMLElement {
  const mark = make('button', { type: 'button', className: 'default', title, ariaLabel: title });
  mark.style.setProperty('--at', String((value - Number(input.min)) / (Number(input.max) - Number(input.min))));
  mark.addEventListener('click', () => setSlider(input, value));
  return make('div', { className: 'marks' }, mark);
}
