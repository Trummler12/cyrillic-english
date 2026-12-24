import { browser } from 'wxt/browser';
import { DEFAULT_PARTS, type Parts } from '../dom/parts.ts';

export type Dialect = 'en-us' | 'en-gb';

export interface Settings {
  enabled: boolean;
  dialect: Dialect;
  /** Lowest phonetic match, in percent, at which a word is respelled. */
  minMatch: number;
  showIpa: boolean;
  /** Kinds of page elements that are respelled. */
  parts: Parts;
  /** Hosts where the user switched the extension off. Kept on this device, as they tell which sites are visited. */
  pausedHosts: string[];
}

export const DEFAULTS: Settings = {
  enabled: true,
  dialect: 'en-us',
  minMatch: 80,
  showIpa: true,
  parts: DEFAULT_PARTS,
  pausedHosts: [],
};

export async function loadSettings(): Promise<Settings> {
  const { pausedHosts, ...synced } = DEFAULTS;
  const [shared, local] = await Promise.all([browser.storage.sync.get(synced), browser.storage.local.get({ pausedHosts })]);
  const settings = { ...shared, ...local } as unknown as Settings;
  // A stored choice lacks the kinds that a later version added.
  return { ...settings, parts: { ...DEFAULT_PARTS, ...settings.parts } };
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
