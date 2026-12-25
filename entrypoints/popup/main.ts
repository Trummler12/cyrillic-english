import { browser } from 'wxt/browser';
import { PART_NAMES } from '../../src/dom/parts.ts';
import { matchesOf, parseSample, type Sample } from '../../src/engine/coverage.ts';
import { PACKS } from '../../src/engine/packs/index.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';
import {
  type Dialect, known, type LanguageChoice, LANGUAGES, lookalikeOf, newLanguage, newScript, type ScriptChoice, SCRIPTS,
} from '../../src/shared/catalog.ts';
import { exclusionOf, isSame, pageOf, type Reach, reachOf, siteOf, withExclusion } from '../../src/shared/exclusions.ts';
import type { AddressRequest } from '../../src/shared/messages.ts';
import { changeExcluded, loadSettings, saveSettings, type Settings } from '../../src/shared/settings.ts';
import { showChoices } from '../../src/ui/choices.ts';
import { byId, localize, translate } from '../../src/ui/dom.ts';
import { make } from '../../src/ui/make.ts';
import { type Estimate, matchSettings } from '../../src/ui/match-settings.ts';
import { rareSettings } from '../../src/ui/rare-settings.ts';
import { huesOf, tintSettings } from '../../src/ui/tint-settings.ts';
import { unfold } from '../../src/ui/unfold.ts';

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
  const name = translate(`part_${part}`);
  const box = make('input', { type: 'checkbox', id: `part-${part}`, checked: parts[part], ariaLabel: name });
  box.addEventListener('change', () => {
    parts[part] = box.checked;
    void saveSettings({ parts });
    showPartCount();
  });
  byId('parts').append(make('div', { className: 'choice' }, box, make('span', { textContent: name })));
}
const partsButton = byId<HTMLButtonElement>('parts-button');
function showPartCount(): void {
  const count = PART_NAMES.filter((part) => parts[part]).length;
  partsButton.textContent = translate('partCount', [String(count), String(PART_NAMES.length)]);
  partsButton.ariaLabel = `${translate('parts')}: ${partsButton.textContent}`;
}
showPartCount();
unfold(partsButton, byId('parts-panel'));

const variantName = (variant: string): string => translate(`variant_${variant.replaceAll('-', '_')}`);
const texts = {
  more: translate('showMore'),
  less: translate('showLess'),
  remove: (name: string) => translate('removeChoice', name),
  variantOf: (name: string) => translate('variantOf', name),
};

const languageName = (id: string): string => translate(`language_${id}`);
const scriptName = (id: string): string => translate(`script_${id}`);
let { languages, scripts } = settings;

const samples = new Map<Dialect, Promise<Sample>>();
const estimates = new Map<string, Promise<Estimate>>();
function sampleOf(dialect: Dialect): Promise<Sample> {
  let sample = samples.get(dialect);
  if (!sample) samples.set(dialect, (sample = fetch(`/sample/${dialect}.tsv`).then((res) => res.text()).then(parseSample)));
  return sample;
}
function estimate({ variant: dialect }: LanguageChoice, { variant }: ScriptChoice): Promise<Estimate> {
  const key = `${dialect}/${variant}`;
  let result = estimates.get(key);
  if (!result) {
    result = sampleOf(dialect).then((sample) => (
      { weights: sample.weights, matches: matchesOf(sample, createTransliterator(PACKS[variant])) }));
    estimates.set(key, result);
  }
  return result;
}

// An arrow key held down on a slider saves many times in a row.
let changes: Partial<Pick<Settings, 'scripts' | 'matches'>> = {};
const saveChanges = limited(() => {
  void saveSettings(changes);
  changes = {};
});

const saveScripts = (): void => {
  changes.scripts = scripts;
  saveChanges();
};

const match = matchSettings({
  languages: () => known(languages, LANGUAGES),
  scripts: () => known(scripts, SCRIPTS),
  matches: settings.matches,
  save: (matches) => {
    changes.matches = matches;
    saveChanges();
  },
  estimate,
  more: (script) => rareSettings(script, {
    name: scriptName(script.id),
    texts: {
      title: translate('rareLetters'),
      hint: translate('rareHint'),
      lower: translate('closerSounds'),
      higher: translate('moreVariety'),
      points: (value) => translate('points', value),
      label: (name) => translate('settingOf', [translate('rareLetters'), name]),
    },
    save: saveScripts,
  }),
  languageName: ({ id, variant }) => (LANGUAGES[id]!.length > 1 ? `${languageName(id)} (${variantName(variant)})` : languageName(id)),
  scriptName,
  texts: {
    title: translate('minMatch'),
    lower: translate('moreWords'),
    higher: translate('closerSounds'),
    marks: translate('marksHint'),
    label: (name) => translate('minMatchOf', name),
    evenWith: (name) => translate('evenWith', name),
  },
});

showChoices(byId('languages'), {
  entries: languages,
  catalog: LANGUAGES,
  create: (id) => newLanguage(id, browser.i18n.getUILanguage()),
  save: (entries) => {
    languages = entries;
    void saveSettings({ languages });
    match.update();
  },
  nameOf: languageName,
  variantName,
  texts: { ...texts, add: translate('addLanguage'), none: translate('noLanguage') },
});

showChoices(byId('scripts'), {
  entries: scripts,
  catalog: SCRIPTS,
  create: newScript,
  save: (entries) => {
    scripts = entries;
    saveScripts();
    match.update();
  },
  nameOf: scriptName,
  variantName,
  settings: match.of,
  colors: (script, save) => tintSettings(script, huesOf(scripts)[scripts.indexOf(script)]!, {
    name: scriptName(script.id),
    example: PACKS[script.variant].graphemes.slice(0, 3).map(({ text }) => text).join(''),
    texts: {
      hue: translate('hue'),
      strength: translate('strength'),
      label: (setting, name) => translate('settingOf', [setting, name]),
    },
    save,
  }),
  lookalike: lookalikeOf,
  arrange: {
    button: translate('arrange'),
    hint: translate('arrangeHint'),
    up: (name) => translate('moveUp', name),
    down: (name) => translate('moveDown', name),
  },
  texts: {
    ...texts,
    add: translate('addScript'),
    none: translate('noScript'),
    colors: translate('colors'),
    looksLike: (name) => translate('looksLike', name),
  },
});

/**
 * Runs at once, and then at most once a second: the browser refuses more than
 * 120 synced writes a minute.
 */
function limited(run: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let waiting = false;
  const next = (): void => {
    clearTimeout(timer);
    timer = undefined;
    if (!waiting) return;
    waiting = false;
    run();
    timer = setTimeout(next, 1000);
  };
  addEventListener('pagehide', next);
  return () => {
    waiting = true;
    if (timer === undefined) next();
  };
}

byId('manage-filters').addEventListener('click', async () => {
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

function showExcluded(entries: readonly string[], address: URL): void {
  const entry = exclusionOf(entries, address);
  here.value = entry ? reachOf(entry) : '';
  // Something else than what this menu would add: the site above a subdomain, or a page with any query.
  const byOther = entry !== null && !isSame(entry, siteOf(address)) && !isSame(entry, pageOf(address));
  // A change from here would lift that entry, and with it the exclusion of other sites.
  here.disabled = byOther && reachOf(entry) === 'site';
  byId('skipped-by').hidden = !byOther;
  if (byOther) byId('skipped-by').textContent = translate('skippedBy', entry);
}

if (address) {
  showExcluded(settings.excluded, address);
  byId('site').textContent = siteOf(address);
  byId('site').title = siteOf(address);
  byId('filter').hidden = false;
  here.addEventListener('change', async () => {
    showExcluded(await changeExcluded((entries) => withExclusion(entries, address, (here.value || null) as Reach | null)), address);
  });
} else {
  byId('not-here').hidden = false;
}
