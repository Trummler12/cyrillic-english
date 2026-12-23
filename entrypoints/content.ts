import { browser } from 'wxt/browser';
import { defineContentScript } from 'wxt/utils/define-content-script';
import '../src/dom/page.css';
import { Respeller } from '../src/dom/respeller.ts';
import { Tooltip } from '../src/dom/tooltip.ts';
import { cyrillicRussian } from '../src/engine/packs/cyrillic-russian.ts';
import { createTransliterator } from '../src/engine/transliterate.ts';
import type { HostRequest, LookupRequest, Pronunciations } from '../src/shared/messages.ts';
import { loadSettings, onSettingsChanged } from '../src/shared/settings.ts';

export default defineContentScript({
  matches: ['http://*/*', 'https://*/*'],
  runAt: 'document_idle',
  async main() {
    const transliterate = createTransliterator(cyrillicRussian);
    let respeller: Respeller | null = null;
    let tooltip: Tooltip | null = null;
    let latest = 0;

    async function refresh(): Promise<void> {
      const turn = ++latest;
      const { enabled, dialect, minMatch, showIpa, pausedHosts } = await loadSettings();
      if (turn !== latest) return;
      respeller?.stop();
      tooltip?.destroy();
      respeller = tooltip = null;
      if (!enabled || pausedHosts.includes(location.hostname)) return;

      tooltip = new Tooltip(document, showIpa);
      respeller = new Respeller(document.body, {
        transliterate,
        minMatch: minMatch / 100,
        lookup: (words) =>
          browser.runtime.sendMessage({ type: 'lookup', dialect, words } satisfies LookupRequest) as Promise<Pronunciations>,
      });
      await respeller.start();
    }

    browser.runtime.onMessage.addListener((message: HostRequest, _sender, sendResponse) => {
      if (message?.type === 'host') sendResponse(location.hostname);
    });
    onSettingsChanged(() => void refresh());
    await refresh();
  },
});
