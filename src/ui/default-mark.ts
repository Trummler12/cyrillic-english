import { make } from './make.ts';

/** A small line on a slider at the value it starts with, given as its place from 0 to 1. Goes right after the slider. */
export function defaultMark(at: number, title: string): HTMLElement {
  const mark = make('span', { className: 'default', title });
  mark.style.setProperty('--at', String(at));
  return make('div', { className: 'marks', ariaHidden: 'true' }, mark);
}
