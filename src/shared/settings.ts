import { browser } from 'wxt/browser';
import { DEFAULT_PARTS, type Parts } from '../dom/parts.ts';
import {
  defaultLanguages, type Dialect, isPaired, known, type LanguageChoice, LANGUAGES, type Matches, newScript, type Pairs, type ScriptChoice, SCRIPTS, withMatch,
} from './catalog.ts';
import { type Exclusion, siteOf } from './exclusions.ts';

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
  matches: null as Matches | null,
  pairs: {} as Pairs,
  showIpa: true,
  parts: DEFAULT_PARTS,
  // From before there were lists of languages and scripts.
  dialect: null as Dialect | null,
  minMatch: null as number | null,
};

export async function loadSettings(): Promise<Settings> {
  const [stored, excluded] = await Promise.all([
    browser.storage.sync.get(SYNCED) as unknown as Promise<typeof SYNCED>,
    loadExcluded(),
  ]);
  const { enabled, showIpa, pairs, dialect, minMatch } = stored;
  const languages = stored.languages ??
    defaultLanguages(browser.i18n.getUILanguage()).map((entry) => (entry.id === 'en' && dialect ? { ...entry, variant: dialect } : entry));
  const matches = stored.matches ??
    (minMatch === null ? {} : LANGUAGES.en!.reduce<Matches>((all, d) => withMatch(all, d, 'cyrillic-russian', minMatch), {}));
  return {
    enabled,
    showIpa,
    excluded,
    languages,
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
  // "pausedHosts" is the name from before single pages could be left out.
  const stored = await browser.storage.local.get({ excluded: [], pausedHosts: [] }) as Record<'excluded' | 'pausedHosts', string[]>;
  return [...new Set([...stored.excluded, ...stored.pausedHosts.map((host) => siteOf(new URL(`http://${host}`)))])];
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
  await browser.storage.local.remove('pausedHosts');
  return excluded;
}

export function onSettingsChanged(listener: () => void): void {
  browser.storage.onChanged.addListener((_changes, area) => {
    if (area === 'sync' || area === 'local') listener();
  });
}
