// Runs the list of the popup with more entries than the extension offers so far.
import { newScript, type ScriptChoice } from '../../src/shared/catalog.ts';
import { showChoices } from '../../src/ui/choices.ts';

declare global {
  interface Window {
    showList: (shown: string[], offered: string[]) => void;
    saved: string[];
  }
}

window.showList = (shown, offered) => {
  showChoices<ScriptChoice>(document.body, {
    entries: shown.map((id) => ({ ...newScript('cyrillic'), id })),
    catalog: Object.fromEntries(offered.map((id) => [id, ['cyrillic-russian']])),
    create: (id) => ({ ...newScript('cyrillic'), id }),
    save: (entries) => (window.saved = entries.map(({ id, on }) => id + (on ? '' : ' off'))),
    nameOf: (id) => id,
    variantName: (variant) => variant,
    texts: { add: 'add', none: 'none', more: 'show more', less: 'show less', remove: (n) => `remove ${n}`, variantOf: (n) => `variant of ${n}` },
  });
};
