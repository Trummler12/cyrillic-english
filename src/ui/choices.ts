import { type Choice, known } from '../shared/catalog.ts';
import { make } from './make.ts';

/** From this many entries on, only the first few are shown until asked for. */
const FOLD_ABOVE = 4;
const SHOWN_WHEN_FOLDED = 3;

export interface ChoicesOptions<T extends Choice> {
  entries: readonly T[];
  /** Everything on offer, with its variants. */
  catalog: Record<string, readonly string[]>;
  create: (id: string) => T;
  save: (entries: T[]) => void;
  nameOf: (id: string) => string;
  variantName: (variant: string) => string;
  /** Settings of a single entry: a button for its row, and what it unfolds. */
  settings?: (entry: T, save: () => void) => { button: HTMLButtonElement; panel: HTMLElement };
  texts: {
    add: string;
    /** Shown when no entry is on. */
    none: string;
    more: string;
    less: string;
    remove: (name: string) => string;
    variantOf: (name: string) => string;
  };
}

/** A list of languages or scripts that can be added, removed and switched on and off. */
export function showChoices<T extends Choice>(root: HTMLElement, options: ChoicesOptions<T>): void {
  const { catalog, nameOf, variantName, texts } = options;
  // Entries that a later version synced stay in the list, but cannot be shown.
  let entries = [...options.entries];
  const shown = (): T[] => known(entries, catalog);
  let unfolded = false;

  const list = make('ul', { className: 'choices' });
  const none = make('p', { className: 'hint', textContent: texts.none });
  const more = make('button', { type: 'button', className: 'more' });
  const add = make('select', { className: 'add', ariaLabel: texts.add });
  root.append(list, more, none, add);

  const save = (): void => {
    none.hidden = shown().some(({ on }) => on);
    options.save(entries);
  };

  function rowOf(entry: T): HTMLElement {
    const name = nameOf(entry.id);
    const remove = make('button', { type: 'button', className: 'remove', textContent: '×', title: texts.remove(name) });
    remove.ariaLabel = remove.title;
    remove.addEventListener('click', ({ detail }) => {
      // The second half of a double click would hit the entry that moved up.
      if (detail > 1) return;
      const at = shown().indexOf(entry);
      entries.splice(entries.indexOf(entry), 1);
      draw();
      save();
      // The button that had the focus is gone.
      const buttons = [...list.querySelectorAll<HTMLElement>('li:not([hidden]) .remove')];
      (buttons[Math.min(at, buttons.length - 1)] ?? add).focus();
    });

    const box = make('input', { type: 'checkbox', checked: entry.on, ariaLabel: name });
    const variants = catalog[entry.id]!;
    // The colon announces the choice of a variant.
    const label = make('span', { className: 'name', title: name }, make('span', { textContent: name }), variants.length > 0 ? ':' : '');
    const row = make('div', { className: 'choice' }, remove, box, label);
    const item = make('li', {}, row);
    item.dataset.id = entry.id;
    item.classList.toggle('off', !entry.on);
    box.addEventListener('change', () => {
      entry.on = box.checked;
      item.classList.toggle('off', !entry.on);
      save();
    });

    if (variants.length > 0) {
      const select = make('select', { ariaLabel: texts.variantOf(name) },
        ...variants.map((value) => make('option', { value, textContent: variantName(value) })));
      select.value = entry.variant;
      select.addEventListener('change', () => {
        entry.variant = select.value;
        save();
      });
      row.append(select);
    }
    // Last in the row, as its width hardly differs between entries, so that the columns line up.
    if (options.settings) {
      const { button, panel } = options.settings(entry, save);
      button.type = 'button';
      button.setAttribute('aria-expanded', 'false');
      panel.hidden = true;
      button.addEventListener('click', () => {
        panel.hidden = !panel.hidden;
        button.setAttribute('aria-expanded', String(!panel.hidden));
      });
      row.append(button);
      item.append(panel);
    }
    return item;
  }

  function fold(): void {
    const foldable = list.children.length > FOLD_ABOVE;
    [...list.children].forEach((item, i) => {
      (item as HTMLElement).hidden = foldable && !unfolded && i >= SHOWN_WHEN_FOLDED;
    });
    more.hidden = !foldable;
    more.textContent = unfolded ? texts.less : texts.more;
    more.setAttribute('aria-expanded', String(unfolded));
  }

  function draw(): void {
    list.replaceChildren(...shown().map(rowOf));
    fold();
    none.hidden = shown().some(({ on }) => on);
    add.replaceChildren(
      make('option', { value: '', textContent: texts.add, hidden: true }),
      ...Object.keys(catalog).map((id) =>
        make('option', { value: id, textContent: nameOf(id), disabled: shown().some((entry) => entry.id === id) })),
    );
    add.value = '';
  }

  more.addEventListener('click', () => {
    unfolded = !unfolded;
    fold();
  });
  add.addEventListener('change', () => {
    entries = [...entries.filter(({ id }) => id !== add.value), options.create(add.value)];
    // The new entry is the last one, which would be folded away.
    unfolded = true;
    draw();
    save();
    list.querySelector<HTMLElement>('li:last-child input')!.focus();
  });
  draw();
}
