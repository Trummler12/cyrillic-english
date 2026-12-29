import { browser } from 'wxt/browser';
import { PART_NAMES } from '../../src/dom/parts.ts';
import { loadHints, loadSettings, saveHints } from '../../src/shared/settings.ts';
import { byId, localize, translate } from '../../src/ui/dom.ts';
import { make } from '../../src/ui/make.ts';
import { reveal, unfold } from '../../src/ui/unfold.ts';
import { showFilter } from './filter.ts';
import { showLists } from './lists.ts';
import { report, save } from './saving.ts';

localize();
const [settings, chosenHints] = await Promise.all([loadSettings(), loadHints()]);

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
  save({ enabled: settings.enabled });
});

const support = byId<HTMLAnchorElement>('support');
support.addEventListener('click', async (event) => {
  // Left to the link itself, the page may open in a window of its own.
  event.preventDefault();
  await browser.tabs.create({ url: support.href });
  window.close();
});

const hintsButton = byId('hints');
hintsButton.title = translate('hints');
hintsButton.ariaLabel = hintsButton.title;
const showHints = (on: boolean): void => {
  hintsButton.setAttribute('aria-pressed', String(on));
  document.body.classList.toggle('hints', on);
};
// Tooltips say the same, but only a pointer can bring them up.
showHints(chosenHints ?? !matchMedia('(hover: hover)').matches);
hintsButton.addEventListener('click', () => {
  const on = !document.body.classList.contains('hints');
  showHints(on);
  void report(saveHints(on));
});

const showIpa = byId<HTMLInputElement>('showIpa');
showIpa.checked = settings.showIpa;
showIpa.addEventListener('change', () => save({ showIpa: showIpa.checked }));

const parts = { ...settings.parts };
for (const part of PART_NAMES) {
  const name = translate(`part_${part}`);
  const box = make('input', { type: 'checkbox', id: `part-${part}`, checked: parts[part], ariaLabel: name });
  box.addEventListener('change', () => {
    parts[part] = box.checked;
    save({ parts });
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
// To the very end of the popup, as nothing comes after this list.
unfold(partsButton, byId('parts-panel'), () => reveal(partsButton, document.body));

showLists(settings);

byId('manage-filters').addEventListener('click', async () => {
  await browser.runtime.openOptionsPage();
  window.close();
});

byId('manage-backup').addEventListener('click', async () => {
  // Unlike `openOptionsPage`, this can lead to a section of the page.
  await browser.tabs.create({ url: browser.runtime.getURL('/options.html#backup') });
  window.close();
});

void showFilter(settings.excluded);
