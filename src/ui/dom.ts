import { browser } from 'wxt/browser';

export const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
export const translate = browser.i18n.getMessage as (key: string, substitutions?: string | string[]) => string;

/** Fills in the texts of the page in the language of the browser. */
export function localize(): void {
  document.documentElement.lang = browser.i18n.getUILanguage();
  for (const element of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
    element.textContent = translate(element.dataset.i18n!);
  }
}
