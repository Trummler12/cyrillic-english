import { readBackup, type Stored, writeBackup } from '../../src/shared/backup.ts';
import { loadStored, replaceStored } from '../../src/shared/settings.ts';
import { byId, translate } from '../../src/ui/dom.ts';

const file = byId<HTMLInputElement>('file');
const undo = byId<HTMLButtonElement>('undo');
/** The settings before the last file or reset. */
let before: Stored | undefined;
let isBusy = false;

function tell(message: string, failed = false): void {
  byId('backup-status').textContent = message;
  byId('backup-status').classList.toggle('failed', failed);
}

/** Without a question first, as one click takes it back. */
async function replace(settings: Stored, message: string, undoable = true): Promise<void> {
  // The second click of a double one would find settings that are half replaced.
  if (isBusy) return;
  isBusy = true;
  try {
    const last = await loadStored();
    await replaceStored(settings);
    // A second reset changes nothing, and must not take the place of what the first one replaced.
    if (!undoable || JSON.stringify(await loadStored()) !== JSON.stringify(last)) {
      before = undoable ? last : undefined;
      byId('undo-row').hidden = !undoable;
    }
    tell(message);
  } catch (error) {
    console.warn('Cyrillic English: saving failed', error);
    tell(translate('unsavedList'), true);
  } finally {
    isBusy = false;
  }
}

byId('save-file').addEventListener('click', async () => {
  const address = URL.createObjectURL(new Blob([writeBackup(await loadStored())], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = address;
  link.download = `cyrillic-english-${new Date().toLocaleDateString('sv')}.json`;
  link.click();
  // Not at once, as the browser may still have to read it.
  setTimeout(() => URL.revokeObjectURL(address), 60_000);
});

byId('load-file').addEventListener('click', () => file.click());
file.addEventListener('change', async () => {
  const chosen = file.files?.[0];
  if (!chosen) return;
  const settings = readBackup(await chosen.text());
  // The same file can then be chosen again.
  file.value = '';
  if (settings) await replace(settings, translate('backupLoaded'));
  else tell(translate('backupBad'), true);
});

byId('reset').addEventListener('click', () => void replace({}, translate('resetDone')));
undo.addEventListener('click', async () => {
  if (!before) return;
  await replace(before, translate('undone'), false);
  // The button that had the focus is gone.
  byId('load-file').focus();
});
