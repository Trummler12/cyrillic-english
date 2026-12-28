import { browser } from 'wxt/browser';
import { DEFAULT_PARTS, type Parts } from '../dom/parts.ts';
import {
  defaultLanguages, isPaired, known, type LanguageChoice, LANGUAGES, type Matches, newScript, type Pairs, type ScriptChoice, SCRIPTS,
} from './catalog.ts';
import type { Stored } from './backup.ts';
import type { Exclusion } from './exclusions.ts';

export interface Settings {
  enabled: boolean;
  /** Languages whose words are respelled. May hold entries of a later version; see `known`. */
  languages: LanguageChoice[];
  /** Scripts they are respelled in, with the same reservation. A word goes to the first one that suits it. */
  scripts: ScriptChoice[];
  matches: Matches;
  pairs: Pairs;
  showIpa: boolean;
  /** Kinds of page elements that are respelled. */
  parts: Parts;
  /** Sites and pages that are left alone. Kept on this device, as they tell what is visited. */
  excluded: Exclusion[];
}

/** What the synced storage may hold. Null stands for "never stored". */
const SYNCED = {
  enabled: true,
  languages: null as LanguageChoice[] | null,
  scripts: null as ScriptChoice[] | null,
  matches: {} as Matches,
  pairs: {} as Pairs,
  showIpa: true,
  parts: DEFAULT_PARTS,
};

export async function loadSettings(): Promise<Settings> {
  const [stored, excluded] = await Promise.all([
    browser.storage.sync.get(SYNCED) as unknown as Promise<typeof SYNCED>,
    loadExcluded(),
  ]);
  const { enabled, showIpa, matches, pairs } = stored;
  return {
    enabled,
    showIpa,
    excluded,
    languages: stored.languages ?? defaultLanguages(browser.i18n.getUILanguage()),
    scripts: stored.scripts ?? [newScript('cyrillic')],
    matches,
    pairs,
    // A stored choice lacks the kinds that a later version added.
    parts: { ...DEFAULT_PARTS, ...stored.parts },
  };
}

/** Whether anything is respelled at all, apart from excluded pages. */
export const isActive = ({ enabled, languages, scripts, pairs }: Settings): boolean => {
  const used = known(scripts, SCRIPTS).filter(({ on }) => on);
  return enabled && known(languages, LANGUAGES).some(({ id, on }) => on && used.some((script) => isPaired(pairs, id, script.id)));
};

export const saveSettings = (changes: Partial<Omit<Settings, 'excluded'>>): Promise<void> => browser.storage.sync.set(changes);

/** Whether the popup explains itself. Kept on this device, as it depends on whether there is a pointer; null if never chosen. */
export async function loadHints(): Promise<boolean | null> {
  const { hints } = await browser.storage.local.get({ hints: null }) as { hints: boolean | null };
  return hints;
}
export const saveHints = (hints: boolean): Promise<void> => browser.storage.local.set({ hints });

async function loadExcluded(): Promise<Exclusion[]> {
  const { excluded } = await browser.storage.local.get({ excluded: [] }) as { excluded: Exclusion[] };
  return excluded;
}

let lastChange: Promise<unknown> = Promise.resolve();

/** Changes the list as it is stored now, which another window may have written to. One change waits for the other. */
export function changeExcluded(change: (entries: Exclusion[]) => Exclusion[]): Promise<Exclusion[]> {
  const result = lastChange.then(() => writeExcluded(change));
  lastChange = result.catch(() => {});
  return result;
}

async function writeExcluded(change: (entries: Exclusion[]) => Exclusion[]): Promise<Exclusion[]> {
  const excluded = [...new Set(change(await loadExcluded()))];
  await browser.storage.local.set({ excluded });
  return excluded;
}

/** What was chosen, without the start values of the rest. */
export async function loadStored(): Promise<Stored> {
  const [synced, local] = await Promise.all([browser.storage.sync.get(Object.keys(SYNCED)), browser.storage.local.get('excluded')]);
  return { ...synced, ...local };
}

/** Puts all settings in the place of the present ones. What is missing goes back to its start value. */
export async function replaceStored({ excluded = [], ...synced }: Stored): Promise<void> {
  // Writing comes first: if the browser refuses, the settings are still there.
  await browser.storage.sync.set(synced);
  await browser.storage.sync.remove(Object.keys(SYNCED).filter((key) => !(key in synced)));
  await changeExcluded(() => excluded);
}

export function onSettingsChanged(listener: () => void): void {
  browser.storage.onChanged.addListener((_changes, area) => {
    if (area === 'sync' || area === 'local') listener();
  });
}
