import { browser } from 'wxt/browser';
import { DEFAULT_PARTS, type Parts } from '../dom/parts.ts';
import type { Exclusion } from './exclusions.ts';

export type Dialect = 'en-us' | 'en-gb';

export interface Settings {
  enabled: boolean;
  dialect: Dialect;
  /** Lowest phonetic match, in percent, at which a word is respelled. */
  minMatch: number;
  showIpa: boolean;
  /** Kinds of page elements that are respelled. */
  parts: Parts;
  /** Sites and pages that are left alone. Kept on this device, as they tell what is visited. */
  excluded: Exclusion[];
}

export const DEFAULTS: Settings = {
  enabled: true,
  dialect: 'en-us',
  minMatch: 85,
  showIpa: true,
  parts: DEFAULT_PARTS,
  excluded: [],
};

export async function loadSettings(): Promise<Settings> {
  const { excluded: _, ...synced } = DEFAULTS;
  const [shared, excluded] = await Promise.all([browser.storage.sync.get(synced), loadExcluded()]);
  const settings = { ...shared, excluded } as unknown as Settings;
  // A stored choice lacks the kinds that a later version added.
  return { ...settings, parts: { ...DEFAULT_PARTS, ...settings.parts } };
}

export const saveSettings = (changes: Partial<Omit<Settings, 'excluded'>>): Promise<void> => browser.storage.sync.set(changes);

async function loadExcluded(): Promise<Exclusion[]> {
  // "pausedHosts" is the name from before single pages could be left out.
  const stored = await browser.storage.local.get({ excluded: [], pausedHosts: [] }) as Record<'excluded' | 'pausedHosts', string[]>;
  return [...new Set([...stored.excluded, ...stored.pausedHosts.map((host) => host.replace(/^www\./, ''))])];
}

/** Changes the list as it is stored now, which another window may have written to. */
export async function changeExcluded(change: (entries: Exclusion[]) => Exclusion[]): Promise<Exclusion[]> {
  const excluded = [...new Set(change(await loadExcluded()))];
  await browser.storage.local.set({ excluded });
  await browser.storage.local.remove('pausedHosts');
  return excluded;
}

export function onSettingsChanged(listener: () => void): void {
  browser.storage.onChanged.addListener((_changes, area) => {
    if (area === 'sync' || area === 'local') listener();
  });
}
