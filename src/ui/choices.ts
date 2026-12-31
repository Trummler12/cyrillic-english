import { type Choice, known, type Lookalikes } from '../shared/catalog.ts';
import { FOLD_ABOVE, SHOWN_WHEN_FOLDED } from '../shared/config.ts';
import type { OwnName } from '../shared/own-names.ts';
import { make } from './make.ts';
import { reveal, unfold } from './unfold.ts';

/** Lists that are arranged together, by the button of one of them. */
export class Arranging {
  on = false;
  readonly #lists: { isSingle: () => boolean; draw: () => void; showButton: () => void }[] = [];

  add(list: { isSingle: () => boolean; draw: () => void; showButton: () => void }): void {
    this.#lists.push(list);
  }

  /** Whether any of the lists has something to arrange. */
  isPossible(): boolean {
    return this.#lists.some(({ isSingle }) => !isSingle());
  }

  toggle(): void {
    this.on = !this.on;
    for (const { draw } of this.#lists) draw();
  }

  /** To be called when a list has got longer or shorter. */
  update(): void {
    this.on &&= this.isPossible();
    for (const { showButton } of this.#lists) showButton();
  }
}

export interface ChoicesOptions<T extends Choice> {
  entries: readonly T[];
  /** Everything on offer, with its variants. */
  catalog: Record<string, readonly string[]>;
  create: (id: string) => T;
  /** The entry that a new one goes above; null for the end of the list. */
  placeAbove?: (added: T) => Promise<T | null>;
  save: (entries: T[]) => void;
  nameOf: (id: string) => string;
  /** Its name in its own language and script, shown where it can be added. */
  ownNameOf?: (id: string) => OwnName;
  variantName: (variant: string) => string;
  /** Leaves out the choice of a variant where there is only one. */
  hidesSingle?: boolean;
  /** Settings of a single entry: a button for its row, and what it unfolds. */
  settings?: (entry: T) => { button: HTMLButtonElement; panel: HTMLElement; onOpen: () => Promise<void> | void };
  /** Colour settings of an entry. They are part of its settings while it is the only one, and shown for all at once otherwise. */
  colors?: (entry: T, save: () => void) => HTMLElement;
  arrange?: {
    together: Arranging;
    up: (name: string) => string;
    down: (name: string) => string;
    /** For the list that has the button, which is the one whose order matters. */
    main?: { button: string; hint: string };
  };
  /** An entry already in the list that a new one would be mistaken for. */
  lookalike?: (id: string, present: readonly string[]) => { id: string; degree: Lookalikes['degree'] } | null;
  texts: {
    add: string;
    /** Shown when no entry is on. */
    none: string;
    /** Explains the last control of the rows, for those who ask for it. */
    help?: string;
    more: string;
    less: string;
    colors?: string;
    remove: (name: string) => string;
    variantOf: (name: string) => string;
    looksLike?: (name: string) => string;
  };
}

/** A list of languages or scripts that can be added, removed and switched on and off. */
export function showChoices<T extends Choice>(root: HTMLElement, options: ChoicesOptions<T>): void {
  const { catalog, nameOf, variantName, texts, arrange } = options;
  // Entries that a later version synced stay in the list, but cannot be shown.
  let entries = [...options.entries];
  const shown = (): T[] => known(entries, catalog);
  /** There is nothing to tell apart or to arrange. */
  const isSingle = (): boolean => shown().length < 2;
  /** The list is being drawn again, which must not scroll. */
  let drawing = false;
  let unfolded = false;
  let coloring = false;
  const isArranging = (): boolean => Boolean(arrange?.together.on) && !isSingle();

  const list = make('ul', { className: 'choices' });
  const none = make('p', { className: 'hint', textContent: texts.none });
  const order = arrange?.main && make('p', { className: 'hint help', textContent: arrange.main.hint });
  const help = make('p', { className: 'hint help below-control', textContent: texts.help ?? '' });
  const more = make('button', { type: 'button', className: 'more' });
  // A list of buttons rather than a <select>, whose options cannot explain themselves, and
  // which on Windows would add the first one at a mere press of an arrow key.
  const add = make('button', { className: 'plain add', textContent: texts.add });
  const offers = make('ul', { className: 'offers' });
  const tools = make('div', { className: 'tools' }, add);
  root.append(list, more, none, help, ...(order ? [order] : []), tools, offers);
  // The list comes after the other buttons, so the focus is taken there.
  const showOffers = unfold(add, offers, () => {
    offers.querySelector<HTMLElement>('button:enabled')?.focus({ preventScroll: true });
    reveal(add, offers);
  });
  root.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || offers.hidden) return;
    // Otherwise the whole popup would close.
    event.preventDefault();
    showOffers(false);
    add.focus();
  });

  // Only a third of the languages fit in, so a letter goes to the next name that begins with it, as in a <select>.
  offers.addEventListener('keydown', ({ key, ctrlKey, metaKey, altKey }) => {
    if (!/^\p{L}$/u.test(key) || ctrlKey || metaKey || altKey) return;
    const buttons = [...offers.querySelectorAll<HTMLElement>('button:enabled')];
    const at = buttons.indexOf(document.activeElement as HTMLElement) + 1;
    const begins = (button: HTMLElement): boolean => [...button.children].some(({ textContent }) => textContent!.slice(0, 1).localeCompare(key, undefined, { sensitivity: 'base' }) === 0);
    [...buttons.slice(at), ...buttons.slice(0, at)].find(begins)?.focus();
  });

  const colorsButton = make('button', { type: 'button', className: 'plain', textContent: texts.colors ?? '' });
  const arrangeButton = make('button', { type: 'button', className: 'plain', textContent: arrange?.main?.button ?? '' });
  if (options.colors) tools.append(colorsButton);
  if (arrange?.main) tools.append(arrangeButton);

  const save = (): void => {
    none.hidden = shown().some(({ on }) => on);
    options.save(entries);
  };

  function removeButton(entry: T, name: string): HTMLElement {
    const remove = make('button', { type: 'button', className: 'remove', textContent: '×', title: texts.remove(name) });
    remove.ariaLabel = remove.title;
    remove.addEventListener('click', ({ detail }) => {
      // The second half of a double click would hit the entry that moved up.
      if (detail > 1) return;
      const at = shown().indexOf(entry);
      entries.splice(entries.indexOf(entry), 1);
      save();
      draw();
      // The button that had the focus is gone.
      const buttons = [...list.querySelectorAll<HTMLElement>('li:not([hidden]) .remove')];
      (buttons[Math.min(at, buttons.length - 1)] ?? add).focus();
    });
    return remove;
  }

  function moveButtons(entry: T, name: string): HTMLElement {
    const button = (step: -1 | 1): HTMLButtonElement => {
      const other = shown()[shown().indexOf(entry) + step];
      const title = (step < 0 ? arrange!.up : arrange!.down)(name);
      const move = make('button', { type: 'button', className: step < 0 ? 'up' : 'down', title, ariaLabel: title, disabled: !other });
      move.addEventListener('click', ({ detail }) => {
        // The rows change places, so the second half of a double click would undo the first.
        if (detail > 1) return;
        const [from, to] = [entries.indexOf(entry), entries.indexOf(other!)];
        [entries[from], entries[to]] = [entries[to]!, entries[from]!];
        save();
        draw();
        const moved = list.querySelector(`[data-id="${CSS.escape(entry.id)}"]`)!;
        const same = moved.querySelector<HTMLButtonElement>(step < 0 ? '.up' : '.down')!;
        (same.disabled ? moved.querySelector<HTMLElement>('.move :enabled')! : same).focus();
      });
      return move;
    };
    return make('span', { className: 'move' }, button(-1), button(1));
  }

  function rowOf(entry: T): HTMLElement {
    const name = nameOf(entry.id);
    const box = make('input', { type: 'checkbox', checked: entry.on, ariaLabel: name });
    const variants = options.hidesSingle && catalog[entry.id]!.length === 1 ? [] : catalog[entry.id]!;
    // The colon announces the choice of a variant.
    const label = make('span', { className: 'name', title: name }, make('span', { textContent: name }), variants.length > 0 ? ':' : '');
    const row = make('div', { className: 'choice' }, isArranging() ? moveButtons(entry, name) : removeButton(entry, name), box, label);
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
      const { button, panel, onOpen } = options.settings(entry);
      unfold(button, panel, () => {
        const ready = onOpen();
        if (drawing) return;
        reveal(button, item);
        // What takes a moment to work out can make it longer.
        void ready?.then(() => reveal(button, item));
      });
      row.append(button);
      item.append(panel);
    }
    const single = isSingle();
    if (options.colors && (single || coloring)) {
      const colors = options.colors(entry, save);
      colors.classList.toggle('inside', single);
      item.append(colors);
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

  function offerOf(id: string): HTMLElement {
    const present = shown().map((entry) => entry.id);
    const name = nameOf(id);
    const own = options.ownNameOf?.(id);
    const count = catalog[id]!.length;
    const label = count > 1 ? `${name} (${count})` : name;
    const offer = make('button', { type: 'button', disabled: present.includes(id) }, make('span', { textContent: label }));
    // Twice the same would say nothing.
    if (own && own.text !== name) offer.append(make('span', { className: 'own', lang: own.lang, textContent: own.text }));
    offer.dataset.id = id;
    const lookalike = offer.disabled ? null : options.lookalike?.(id, present);
    if (lookalike) {
      offer.className = lookalike.degree;
      offer.title = texts.looksLike!(nameOf(lookalike.id));
      offer.setAttribute('aria-description', offer.title);
    }
    offer.addEventListener('click', async () => {
      // A second click must not add it twice while its place is worked out.
      offer.disabled = true;
      const added = options.create(id);
      // Without its place, it can still be added.
      const next = await options.placeAbove?.(added).catch(() => null) ?? null;
      const others = entries.filter((entry) => entry.id !== id);
      const at = next ? others.indexOf(next) : -1;
      entries = at < 0 ? [...others, added] : others.toSpliced(at, 0, added);
      // At the end of the list, it would be folded away.
      unfolded = true;
      showOffers(false);
      save();
      draw();
      list.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"] input`)!.focus();
    });
    const item = make('li', {}, offer);
    if (lookalike) item.append(make('p', { className: 'hint help', ariaHidden: 'true', textContent: offer.title }));
    return item;
  }

  function draw(): void {
    if (isSingle()) coloring = false;
    // Moving something out of the shown part would make it vanish.
    unfolded ||= isArranging();
    // What was open stays open.
    const open = [...list.querySelectorAll<HTMLElement>('li:has([aria-expanded="true"])')].map((item) => item.dataset.id);
    list.replaceChildren(...shown().map(rowOf));
    drawing = true;
    for (const id of open) list.querySelector<HTMLElement>(`[data-id="${CSS.escape(id!)}"] [aria-expanded]`)?.click();
    drawing = false;
    fold();
    none.hidden = shown().some(({ on }) => on);
    if (order) order.hidden = isSingle();
    // By name, as the list on offer gets long.
    offers.replaceChildren(...Object.keys(catalog).sort((a, b) => nameOf(a).localeCompare(nameOf(b))).map(offerOf));
    colorsButton.hidden = isSingle();
    colorsButton.setAttribute('aria-pressed', String(coloring));
    // Buttons without any effect would only raise questions.
    const present = shown().map(({ id }) => id);
    add.hidden = Object.keys(catalog).every((id) => present.includes(id));
    arrange?.together.update();
  }

  function showButton(): void {
    arrangeButton.hidden = !arrange!.together.isPossible();
    arrangeButton.setAttribute('aria-pressed', String(arrange!.together.on));
  }

  more.addEventListener('click', () => {
    unfolded = !unfolded;
    fold();
  });
  colorsButton.addEventListener('click', () => {
    coloring = !coloring;
    draw();
  });
  arrangeButton.addEventListener('click', () => {
    const { top } = arrangeButton.getBoundingClientRect();
    arrange!.together.toggle();
    // A list above may have unfolded, but the button should stay under the pointer.
    scrollBy(0, arrangeButton.getBoundingClientRect().top - top);
  });
  arrange?.together.add({ isSingle, draw, showButton });
  draw();
}
