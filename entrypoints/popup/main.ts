import { browser } from 'wxt/browser';
import { PART_NAMES } from '../../src/dom/parts.ts';
import { exclusionOf, type Reach, reachOf, siteOf, withExclusion } from '../../src/shared/exclusions.ts';
import type { AddressRequest } from '../../src/shared/messages.ts';
import { changeExcluded, type Dialect, loadSettings, saveSettings } from '../../src/shared/settings.ts';
import { byId, localize, translate } from '../../src/ui/dom.ts';

localize();
const settings = await loadSettings();

const enabled = byId('enabled');
const showEnabled = (): void => {
  enabled.setAttribute('aria-checked', String(settings.enabled));
  byId('enabled-state').textContent = translate(settings.enabled ? 'active' : 'inactive');
  document.body.classList.toggle('inactive', !settings.enabled);
};
showEnabled();
enabled.addEventListener('click', () => {
  settings.enabled = !settings.enabled;
  showEnabled();
  void saveSettings({ enabled: settings.enabled });
});

const showIpa = byId<HTMLInputElement>('showIpa');
showIpa.checked = settings.showIpa;
showIpa.addEventListener('change', () => void saveSettings({ showIpa: showIpa.checked }));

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

byId('open-excluded').addEventListener('click', async () => {
  await browser.runtime.openOptionsPage();
  window.close();
});

async function currentAddress(): Promise<URL | null> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) return null;
  // Browser pages and stores run no content script, so nobody answers there.
  const address: string | null = await browser.tabs.sendMessage(tab.id, { type: 'address' } satisfies AddressRequest).catch(() => null);
  return address ? new URL(address) : null;
}

const address = await currentAddress();
const here = byId<HTMLSelectElement>('here');

function showExcluded(entries: readonly string[]): void {
  byId('open-excluded').textContent = translate('openExcluded', String(entries.length));
  if (!address) return;
  const entry = exclusionOf(entries, address);
  here.value = entry ? reachOf(entry) : '';
  // Something else than what this menu would add, such as the site above a subdomain.
  const byOther = entry !== null && reachOf(entry) === 'site' && entry !== siteOf(address);
  byId('skipped-by').hidden = !byOther;
  if (byOther) byId('skipped-by').textContent = translate('skippedBy', entry);
}

showExcluded(settings.excluded);
if (address) {
  byId('here-title').textContent = siteOf(address);
  here.hidden = false;
  here.addEventListener('change', async () => {
    showExcluded(await changeExcluded((entries) => withExclusion(entries, address, (here.value || null) as Reach | null)));
  });
} else {
  byId('not-here').hidden = false;
}
