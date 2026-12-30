import { browser } from 'wxt/browser';
import { defineBackground } from 'wxt/utils/define-background';
import type { Letters } from '../src/engine/letters.ts';
import { BONUSES, packFor } from '../src/engine/packs/index.ts';
import { type Dictionary, lookUp, openDictionary } from '../src/lang/dictionary.ts';
import { RULES } from '../src/lang/rules.ts';
import { type Dialect, languageOf } from '../src/shared/catalog.ts';
import type { AddressRequest, FrameBubble, LettersRequest, LookupRequest, PageAddressRequest, PageChange, Pronunciations, SelectionRequest } from '../src/shared/messages.ts';
import { isActive, loadSettings, onSettingsChanged } from '../src/shared/settings.ts';

// One copy here serves all tabs; in the content script every tab would load its own.
const dictionaries = new Map<Dialect, Promise<Dictionary>>();

function getDictionary(dialect: Dialect): Promise<Dictionary> {
  let dictionary = dictionaries.get(dialect);
  if (!dictionary) {
    // The build compresses them, see wxt.config.ts.
    dictionary = fetch(browser.runtime.getURL(`/dict/${dialect}.tsv.gz` as '/'))
      .then((res) => new Response(res.body!.pipeThrough(new DecompressionStream('gzip'))).text())
      .then(openDictionary);
    dictionary.catch(() => dictionaries.delete(dialect));
    dictionaries.set(dialect, dictionary);
  }
  return dictionary;
}

async function answer({ dialect, words }: LookupRequest): Promise<Pronunciations> {
  const dictionary = await getDictionary(dialect);
  const found: Pronunciations = {};
  for (const word of words) {
    const pronunciations = lookUp(dictionary, word, RULES[languageOf(dialect)]);
    if (pronunciations) found[word] = pronunciations;
  }
  return found;
}

const ICON_SIZES = [16, 32, 48, 96, 128];

async function showState(): Promise<void> {
  const active = isActive(await loadSettings());
  const name = active ? '' : 'inactive-';
  await Promise.all([
    browser.contextMenus.update(COPY, { visible: active }).catch(() => {}),
    browser.action.setIcon({ path: Object.fromEntries(ICON_SIZES.map((size) => [size, `/icon/${name}${size}.png`])) }),
    browser.action.setTitle({ title: active ? 'Cyrillic English' : `Cyrillic English (${browser.i18n.getMessage('inactive')})` }),
  ]);
}

/** The entry in the menu of selected text. */
const COPY = 'copy-respelled';

/** Anew each time the browser starts, as its language may be another one by then. */
async function createMenu(): Promise<void> {
  await browser.contextMenus.removeAll();
  browser.contextMenus.create({
    id: COPY,
    contexts: ['selection'],
    // Nothing is respelled on pages of the browser, in its stores and in PDF files.
    documentUrlPatterns: ['http://*/*', 'https://*/*'],
    title: browser.i18n.getMessage('copyRespelled'),
  });
  await showState();
}

export default defineBackground(() => {
  // The browser forgets the icon when it closes, and only starts this script for an event.
  browser.runtime.onStartup.addListener(() => void createMenu());
  browser.runtime.onInstalled.addListener(({ reason }) => {
    void createMenu();
    if (reason === 'install') void browser.tabs.create({ url: browser.runtime.getURL('/welcome.html') });
  });
  browser.contextMenus.onClicked.addListener(({ selectionText = '', frameId = 0 }, tab) => {
    if (tab?.id === undefined) return;
    const text: Promise<string> = browser.tabs.sendMessage(tab.id, { type: 'selection', text: selectionText } satisfies SelectionRequest, { frameId })
      // Nothing runs on pages of the browser itself.
      .then((shown) => shown ?? selectionText, () => selectionText);
    // Right away and with the text to follow, as Firefox only allows it within this event.
    if (import.meta.env.FIREFOX) navigator.clipboard.write([new ClipboardItem({ 'text/plain': text })]).catch((error: unknown) => console.warn('Copying failed', error));
  });
  onSettingsChanged(() => void showState());
  void showState();

  browser.runtime.onMessage.addListener((message: LettersRequest | LookupRequest | PageAddressRequest | PageChange | FrameBubble, sender, sendResponse) => {
    const tab = sender.tab?.id;
    if (message?.type === 'page-changed' && tab !== undefined) {
      void browser.tabs.sendMessage(tab, message).catch(() => {});
      return;
    }
    if (message?.type === 'frame-bubble' && tab !== undefined) {
      void browser.tabs.sendMessage(tab, message, { frameId: 0 }).catch(() => {});
      return;
    }
    if (message?.type === 'page-address' && tab !== undefined) {
      browser.tabs.sendMessage(tab, { type: 'address' } satisfies AddressRequest, { frameId: 0 })
        .then(sendResponse, () => sendResponse(null));
      return true;
    }
    if (message?.type === 'letters') {
      const { variant, dialect } = message;
      sendResponse({ pack: packFor(variant, dialect), bonuses: BONUSES[variant][dialect] } satisfies Letters);
      return;
    }
    if (message?.type !== 'lookup') return;
    answer(message).then(sendResponse, (error) => {
      console.error('Dictionary lookup failed', error);
      sendResponse(null);
    });
    return true;
  });
});
