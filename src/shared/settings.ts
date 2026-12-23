import { browser } from 'wxt/browser';
import type { Fit } from '../engine/script-pack.ts';

export type Dialect = 'en-us' | 'en-gb';

export interface Settings {
  enabled: boolean;
  dialect: Dialect;
  tolerance: Fit;
  showIpa: boolean;
  /** Hosts where the user switched the extension off. */
  pausedHosts: string[];
}

export const DEFAULTS: Settings = {
  enabled: true,
  dialect: 'en-us',
  tolerance: 2,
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
