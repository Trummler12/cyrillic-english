// Runs the list of the popup with more entries than the extension offers so far.
import { newScript, type ScriptChoice } from '../../src/shared/catalog.ts';
import { showChoices } from '../../src/ui/choices.ts';
import { make } from '../../src/ui/make.ts';

declare global {
  interface Window {
    /** Entries whose name starts with "plain" have no variants. */
    showList: (shown: string[], offered: string[], add?: string) => void;
    saved: string[];
  }
}

window.showList = (shown, offered, add = 'add') => {
  showChoices<ScriptChoice>(document.body, {
    entries: shown.map((id) => ({ ...newScript('cyrillic'), id })),
    catalog: Object.fromEntries(offered.map((id) => [id, id.startsWith('plain') ? [] : ['cyrillic-russian']])),
    create: (id) => ({ ...newScript('cyrillic'), id }),
    save: (entries) => (window.saved = entries.map(({ id, on }) => id + (on ? '' : ' off'))),
    nameOf: (id) => id,
    variantName: () => 'variant',
    settings: () => ({ button: make('button', { className: 'match', textContent: '≥ 85 %' }), panel: make('div'), onOpen: () => {} }),
    texts: { add, none: 'none', more: 'show more', less: 'show less', remove: (n) => `remove ${n}`, variantOf: (n) => `variant of ${n}` },
  });
};
