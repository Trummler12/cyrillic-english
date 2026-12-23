import { browser } from 'wxt/browser';

export type Dialect = 'en-us' | 'en-gb';

export interface Settings {
  enabled: boolean;
  dialect: Dialect;
  /** Lowest phonetic match, in percent, at which a word is respelled. */
  minMatch: number;
  showIpa: boolean;
  /** Hosts where the user switched the extension off. */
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
  return (await browser.storage.sync.get({ ...DEFAULTS })) as unknown as Settings;
}

export async function saveSettings(changes: Partial<Settings>): Promise<void> {
  await browser.storage.sync.set(changes);
}

export function onSettingsChanged(listener: () => void): void {
  browser.storage.onChanged.addListener((_changes, area) => {
    if (area === 'sync') listener();
  });
}
