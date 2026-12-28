import { browser } from 'wxt/browser';

export const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
export const translate = browser.i18n.getMessage as (key: string, substitutions?: string | string[]) => string;

/** Fills in the texts of the page in the language of the browser. */
export function localize(): void {
  // They are in English where that language is not on offer, and a screen reader picks its voice by this.
  document.documentElement.lang = translate('locale');
  for (const element of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
    element.textContent = translate(element.dataset.i18n!);
  }
}
