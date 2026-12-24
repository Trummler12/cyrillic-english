import { browser } from 'wxt/browser';
import { PART_NAMES } from '../../src/dom/parts.ts';
import type { HostRequest } from '../../src/shared/messages.ts';
import { type Dialect, loadSettings, saveSettings } from '../../src/shared/settings.ts';

const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const translate = browser.i18n.getMessage as (key: string, substitutions?: string) => string;

document.documentElement.lang = browser.i18n.getUILanguage();
for (const element of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
  element.textContent = translate(element.dataset.i18n!);
}

const settings = await loadSettings();

for (const key of ['enabled', 'showIpa'] as const) {
  const box = byId<HTMLInputElement>(key);
  box.checked = settings[key];
  box.addEventListener('change', () => void saveSettings({ [key]: box.checked }));
}

const parts = { ...settings.parts };
for (const part of PART_NAMES) {
  const row = document.createElement('label');
  row.className = 'row';
  const name = document.createElement('span');
  name.textContent = translate(`part_${part}`);
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.id = `part-${part}`;
  box.checked = parts[part];
  box.addEventListener('change', () => {
    parts[part] = box.checked;
    void saveSettings({ parts });
  });
  row.append(name, box);
  byId('parts').append(row);
}

const dialect = byId<HTMLSelectElement>('dialect');
dialect.value = settings.dialect;
dialect.addEventListener('change', () => void saveSettings({ dialect: dialect.value as Dialect }));

const minMatch = byId<HTMLInputElement>('minMatch');
const showMinMatch = (): void => {
  byId('minMatchValue').textContent = `${minMatch.value} %`;
};
minMatch.value = String(settings.minMatch);
showMinMatch();
minMatch.addEventListener('input', showMinMatch);
minMatch.addEventListener('change', () => void saveSettings({ minMatch: Number(minMatch.value) }));

async function currentHost(): Promise<string | null> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) return null;
  // Browser pages and stores run no content script, so nobody answers there.
  return browser.tabs.sendMessage(tab.id, { type: 'host' } satisfies HostRequest).catch(() => null);
}

const host = await currentHost();
if (host) {
  const box = byId<HTMLInputElement>('host');
  byId('host-label').textContent = translate('onHost', host);
  box.checked = !settings.pausedHosts.includes(host);
  box.addEventListener('change', async () => {
    const others = (await loadSettings()).pausedHosts.filter((h) => h !== host);
    await saveSettings({ pausedHosts: box.checked ? others : [...others, host] });
  });
  byId('host-row').hidden = false;
} else {
  byId('no-host').hidden = false;
}
