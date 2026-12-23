import { browser } from 'wxt/browser';
import { defineBackground } from 'wxt/utils/define-background';
import { type Dictionary, lookUp, parseDictionary } from '../src/lang/dictionary.ts';
import type { LookupRequest, Pronunciations } from '../src/shared/messages.ts';
import type { Dialect } from '../src/shared/settings.ts';

// One copy here serves all tabs; in the content script every tab would parse its own.
const dictionaries = new Map<Dialect, Promise<Dictionary>>();

function getDictionary(dialect: Dialect): Promise<Dictionary> {
  let dictionary = dictionaries.get(dialect);
  if (!dictionary) {
    dictionary = fetch(browser.runtime.getURL(`/dict/${dialect}.tsv`))
      .then((res) => res.text())
      .then(parseDictionary);
    dictionary.catch(() => dictionaries.delete(dialect));
    dictionaries.set(dialect, dictionary);
  }
  return dictionary;
}

async function answer({ dialect, words }: LookupRequest): Promise<Pronunciations> {
  const dictionary = await getDictionary(dialect);
  const found: Pronunciations = {};
  for (const word of words) {
    const pronunciations = lookUp(dictionary, word);
    if (pronunciations) found[word] = pronunciations;
  }
  return found;
}

export default defineBackground(() => {
  browser.runtime.onMessage.addListener((message: LookupRequest, _sender, sendResponse) => {
    if (message?.type !== 'lookup') return;
    answer(message).then(sendResponse, (error) => {
      console.error('Dictionary lookup failed', error);
      sendResponse(null);
    });
    return true;
  });
});
