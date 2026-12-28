import { closestAcross } from './trees.ts';

const HEADINGS = 'h1, h2, h3, h4, h5, h6, [role="heading"]';

/** Kinds of page elements that can be left out, in the order the popup lists them. */
const SELECTORS = {
  headings: HEADINGS,
  // On news sites, a link often holds a whole teaser with a heading and a text, or is the heading. These do not read
  // as links, and are most of the text there.
  links: `:is(a[href], [role="link"]):not(:has(${HEADINGS}, p), :is(${HEADINGS}) *)`,
  buttons: 'button, summary, [role="button"]',
  menus: 'nav, menu, [role="navigation"], [role="menu"], [role="menubar"], [role="tablist"], [role="toolbar"], [role="listbox"], [role="tree"]',
  labels: 'label, legend, [role="checkbox"], [role="radio"], [role="switch"]',
  // Some pages still use tables for layout and mark them this way.
  tables: 'table:not([role="presentation"], [role="none"]), [role="table"], [role="grid"]',
  code: 'code, pre, kbd, samp, var, [role="code"]',
};

export type Part = keyof typeof SELECTORS;
export type Parts = Record<Part, boolean>;

export const PART_NAMES = Object.keys(SELECTORS) as Part[];

export const DEFAULT_PARTS: Parts = {
  headings: true,
  links: true,
  buttons: true,
  menus: true,
  labels: true,
  tables: true,
  code: false,
};

// Text fields are not a choice: respelling them would get in the way of typing, or be saved by the page.
const NEVER =
  'head, script, style, noscript, template, textarea, input, select, option, math, svg, canvas, iframe, object, ruby, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [translate="no"], .notranslate, cyren-t, cyren-tip';

/** Which elements of a page are respelled, as selectors. */
export interface Scope {
  /** Not read at all. */
  skipped: string;
  /** Read, because a sentence can only be judged as a whole, but shown as it is. */
  kept: string;
}

export function scopeOf(parts: Parts): Scope {
  const kept = PART_NAMES.filter((part) => part !== 'code' && !parts[part]).map((part) => SELECTORS[part]);
  return {
    skipped: parts.code ? NEVER : `${NEVER}, ${SELECTORS.code}`,
    kept: kept.join(', ') || ':not(*)',
  };
}

export const isSkipped = (node: Node, { skipped }: Scope): boolean => closestAcross(node, skipped) !== null;
