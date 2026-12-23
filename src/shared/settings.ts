import { browser } from 'wxt/browser';

export type Dialect = 'en-us' | 'en-gb';

export interface Settings {
  enabled: boolean;
  dialect: Dialect;
  /** Lowest phonetic match, in percent, at which a word is respelled. */
  minMatch: number;
  showIpa: boolean;
  /** Hosts where the user switched the extension off. Kept on this device, as they tell which sites are visited. */
  pausedHosts: string[];
}

export const DEFAULTS: Settings = {
  enabled: true,
  dialect: 'en-us',
  minMatch: 80,
  showIpa: true,
  pausedHosts: [],
};

export async function loadSettings(): Promise<Settings> {
  const { pausedHosts, ...synced } = DEFAULTS;
  const [shared, local] = await Promise.all([browser.storage.sync.get(synced), browser.storage.local.get({ pausedHosts })]);
  return { ...shared, ...local } as unknown as Settings;
}

export async function saveSettings(changes: Partial<Settings>): Promise<void> {
  const { pausedHosts, ...synced } = changes;
  if (pausedHosts) await browser.storage.local.set({ pausedHosts });
  if (Object.keys(synced).length > 0) await browser.storage.sync.set(synced);
}

export function onSettingsChanged(listener: () => void): void {
  browser.storage.onChanged.addListener((_changes, area) => {
    if (area === 'sync' || area === 'local') listener();
  });
}
