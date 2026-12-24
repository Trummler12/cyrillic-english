import { browser } from 'wxt/browser';
import { PART_NAMES } from '../../src/dom/parts.ts';
import { LANGUAGES, newLanguage, newScript, type ScriptChoice, SCRIPTS } from '../../src/shared/catalog.ts';
import { exclusionOf, type Reach, reachOf, siteOf, withExclusion } from '../../src/shared/exclusions.ts';
import type { AddressRequest } from '../../src/shared/messages.ts';
import { changeExcluded, loadSettings, saveSettings } from '../../src/shared/settings.ts';
import { showChoices } from '../../src/ui/choices.ts';
import { byId, localize, translate } from '../../src/ui/dom.ts';
import { make } from '../../src/ui/make.ts';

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
  });
  byId('parts').append(make('div', { className: 'row' }, make('span', { textContent: name }), box));
}

const variantName = (variant: string): string => translate(`variant_${variant.replaceAll('-', '_')}`);
const texts = {
  more: translate('showMore'),
  less: translate('showLess'),
  remove: (name: string) => translate('removeChoice', name),
  variantOf: (name: string) => translate('variantOf', name),
};

showChoices(byId('languages'), {
  entries: settings.languages,
  catalog: LANGUAGES,
  create: (id) => newLanguage(id, browser.i18n.getUILanguage()),
  save: (languages) => void saveSettings({ languages }),
  nameOf: (id) => translate(`language_${id}`),
  variantName,
  texts: { ...texts, add: translate('addLanguage'), none: translate('noLanguage') },
});

const scriptName = (id: string): string => translate(`script_${id}`);
showChoices(byId('scripts'), {
  entries: settings.scripts,
  catalog: SCRIPTS,
  create: newScript,
  save: (scripts) => void saveSettings({ scripts }),
  nameOf: scriptName,
  variantName,
  settings: matchSetting,
  texts: { ...texts, add: translate('addScript'), none: translate('noScript') },
});

/**
 * Runs at once, and then at most once a second: an arrow key held down on the slider
 * changes it many times, and the browser refuses more than 120 synced writes a minute.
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

/** The minimum match shows in the row of its script; the slider unfolds from there. */
function matchSetting(script: ScriptChoice, save: () => void): { button: HTMLButtonElement; panel: HTMLElement } {
  const name = translate('minMatchOf', scriptName(script.id));
  const button = make('button', { className: 'match', title: name });
  const slider = make('input', { type: 'range', min: '70', max: '95', step: '1', value: String(script.minMatch), ariaLabel: name });
  const show = (): void => {
    button.textContent = `≥ ${slider.value} %`;
    button.ariaLabel = `${name}: ${slider.value} %`;
  };
  show();
  slider.addEventListener('input', show);
  const saveSoon = limited(save);
  slider.addEventListener('change', () => {
    script.minMatch = Number(slider.value);
    saveSoon();
  });
  const ends = make('p', { className: 'row hint', ariaHidden: 'true' },
    make('span', { textContent: translate('moreWords') }), make('span', { textContent: translate('closerSounds') }));
  return { button, panel: make('div', { className: 'panel' }, make('span', { textContent: translate('minMatch') }), slider, ends) };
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
  // Something else than what this menu would add, such as the site above a subdomain.
  const byOther = entry !== null && reachOf(entry) === 'site' && entry !== siteOf(address);
  // A change from here would lift that entry, and with it the exclusion of other sites.
  here.disabled = byOther;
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
