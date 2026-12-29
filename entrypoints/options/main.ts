import './backup.ts';
import { type Exclusion, hasPage, isSame, pageOf, parseAddress, reachOf, siteOf } from '../../src/shared/exclusions.ts';
import { changeExcluded, loadSettings, onSettingsChanged } from '../../src/shared/settings.ts';
import { byId, localize, translate } from '../../src/ui/dom.ts';

localize();
document.title = `${translate('excludedTitle')} – Cyrillic English`;

const add = byId<HTMLButtonElement>('add');
const form = byId<HTMLFormElement>('form');
const input = byId<HTMLInputElement>('address');
const list = byId('entries');
add.setAttribute('aria-label', translate('addAddress'));
add.title = translate('addAddress');

let entries: Exclusion[] = [];

/** Turns "%C3%A4" back into "ä", as far as the address allows. */
function readable(entry: Exclusion): string {
  try {
    return decodeURI(entry);
  } catch {
    return entry;
  }
}

function show(next: Exclusion[]): void {
  entries = next.toSorted((a, b) => a.localeCompare(b));
  list.replaceChildren(...entries.map((entry) => {
    const item = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = readable(entry);
    const kind = document.createElement('small');
    kind.className = 'hint';
    kind.textContent = translate(reachOf(entry));
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'remove';
    remove.textContent = '×';
    remove.title = translate('removeEntry', readable(entry));
    remove.setAttribute('aria-label', remove.title);
    // The second half of a double click would hit the entry that moved up.
    remove.addEventListener('click', ({ detail }) => {
      if (detail < 2) void removeEntry(entry);
    });
    item.append(name, kind, remove);
    return item;
  }));
  byId('empty').hidden = entries.length > 0;
}

function tell(message: string, failed = false): void {
  byId('status').textContent = message;
  byId('status').classList.toggle('failed', failed);
}

/** Gives nothing if the browser does not store the list. */
async function change(to: (all: Exclusion[]) => Exclusion[]): Promise<Exclusion[] | undefined> {
  try {
    return await changeExcluded(to);
  } catch (error) {
    console.warn('Cyrillic English: saving failed', error);
    tell(translate('unsavedList'), true);
    return undefined;
  }
}

async function removeEntry(entry: Exclusion): Promise<void> {
  const at = entries.indexOf(entry);
  const left = await change((all) => all.filter((e) => e !== entry));
  if (!left) return;
  show(left);
  tell(translate('removed', readable(entry)));
  // The button that had the focus is gone.
  const buttons = list.querySelectorAll('button');
  (buttons[Math.min(at, buttons.length - 1)] ?? add).focus();
}

function openForm(open: boolean): void {
  form.hidden = !open;
  add.setAttribute('aria-expanded', String(open));
  form.reset();
  update();
  (open ? input : add).focus();
}

function fail(message: string): void {
  byId('error').textContent = message;
  input.setAttribute('aria-invalid', String(message !== ''));
}

/** Offers the choice between page and site as soon as the address names a page. */
function update(): void {
  const address = parseAddress(input.value);
  fail('');
  byId('reach').hidden = !address || !hasPage(address);
  if (!address) return;
  byId('page-entry').textContent = readable(pageOf(address));
  byId('site-entry').textContent = siteOf(address);
}

add.addEventListener('click', () => openForm(Boolean(form.hidden)));
byId('cancel').addEventListener('click', () => openForm(false));
form.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') openForm(false);
});
input.addEventListener('input', update);
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const address = parseAddress(input.value);
  if (!address) {
    fail(translate('badAddress'));
    return input.focus();
  }
  const page = hasPage(address) && new FormData(form).get('reach') === 'page';
  const entry = page ? pageOf(address) : siteOf(address);
  if (entries.some((known) => isSame(known, entry))) {
    fail(translate('knownAddress', readable(entry)));
    return input.focus();
  }
  // Not after storing, as the next address may be on its way by then.
  openForm(false);
  const all = await change((all) => [...all, entry]);
  if (!all) {
    // To try again without typing it once more, unless the next address is on its way.
    if (form.hidden) {
      openForm(true);
      input.value = readable(entry);
      update();
    }
    return;
  }
  show(all);
  tell(translate('added', readable(entry)));
});

const reload = async (): Promise<void> => {
  const { excluded } = await loadSettings();
  // Drawing the same list again would take the focus away.
  if (excluded.toSorted().join('\n') !== entries.toSorted().join('\n')) show(excluded);
};
// Listening comes first, so that no change gets lost while the list loads.
onSettingsChanged(() => void reload());
show((await loadSettings()).excluded);
// Not before the list is there, as it moves this section.
if (location.hash === '#backup') byId('backup').scrollIntoView();
