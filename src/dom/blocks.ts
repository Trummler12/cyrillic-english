const SKIPPED =
  'head, script, style, noscript, template, textarea, input, select, option, code, pre, kbd, samp, var, math, svg, canvas, iframe, object, ruby, [contenteditable]:not([contenteditable="false"]), [translate="no"], .notranslate, cyren-t, cyren-tip';
/** Skipped elements that leave no trace in the text around them. */
const INVISIBLE = 'script, style, noscript, template, cyren-t';
/** Skipped elements with text, which can be a part of the word next to them. */
const OPAQUE = 'code, kbd, samp, var, math, ruby, [contenteditable], [translate="no"], .notranslate';

const INLINE = new Set(
  'A ABBR B BDI BDO CITE DEL DFN EM FONT I INS LABEL MARK Q S SMALL SPAN STRONG SUB SUP TIME U'.split(' '),
);
const INLINE_BOXES = new Set('IMG PICTURE VIDEO AUDIO EMBED METER PROGRESS'.split(' '));

/** From this length on, a block is cut at its next line break, so that no single one blocks the page. */
const LONG_BLOCK = 4000;

export interface Piece {
  node: Text;
  text: string;
  /** Where the piece begins in the text of its block. */
  start: number;
  /** The page declares another language for it than English. */
  foreign: boolean;
}

/** Text that a reader sees as one run. */
export interface Block {
  element: Element;
  text: string;
  pieces: Piece[];
}

export const isSkipped = (element: Element): boolean => element.closest(SKIPPED) !== null;

const isEnglish = (lang: string): boolean => /^en\b/i.test(lang);

export function declaresEnglish(element: Element): boolean {
  return isEnglish(element.closest('[lang]')?.getAttribute('lang') ?? '');
}

function isInline(element: Element): boolean {
  if (!INLINE.has(element.tagName)) return false;
  // Menus often lay out links as boxes of their own. A float can be the first letter of a word.
  const { display, cssFloat } = getComputedStyle(element);
  return cssFloat !== 'none' || !/^(?:block|flex|grid|table|list-item|flow-root)/.test(display);
}

function blockOf(node: Node): Element | null {
  let element = node.parentElement;
  while (element?.parentElement && isInline(element)) element = element.parentElement;
  return element;
}

/**
 * Collects the text around changed nodes. An element brings everything inside it;
 * a text node or inline element brings the block it is part of, because a
 * sentence can only be judged as a whole.
 */
export function collectBlocks(changed: Iterable<Node>, textOf: (node: Text) => string): Block[] {
  const whole = new Set<Element>();
  const own = new Set<Element>();
  for (const node of changed) {
    if (!node.isConnected) continue;
    if (node instanceof Element) whole.add(node);
    if (!(node instanceof Element) || isInline(node)) {
      const block = blockOf(node);
      if (block) own.add(block);
    }
  }
  const covered = (element: Element | null): boolean => {
    for (let e = element; e; e = e.parentElement) if (whole.has(e)) return true;
    return false;
  };

  const blocks: Block[] = [];
  for (const root of whole) {
    if (!isSkipped(root) && !covered(root.parentElement)) walk(root, isInline(root) ? null : root, true);
  }
  for (const root of own) if (!isSkipped(root) && !covered(root)) walk(root, root, false);
  return blocks.filter(({ text }) => /[A-Za-z]/.test(text));

  /** Without an owner, text that belongs to a block outside the root is left out. */
  function walk(root: Element, owner: Element | null, deep: boolean): void {
    let open: Block | null = null;

    const append = (element: Element | null, text: string): Block | null => {
      if (!element) return null;
      if (open?.element !== element) blocks.push((open = { element, text: '', pieces: [] }));
      open!.text += text;
      return open;
    };

    const visit = (parent: Element, block: Element | null, foreign: boolean): void => {
      for (let child = parent.firstChild; child; child = child.nextSibling) {
        if (child instanceof Text) {
          const text = textOf(child);
          if (text === '') continue;
          const start = open?.element === block ? open!.text.length : 0;
          append(block, text)?.pieces.push({ node: child, text, start, foreign });
        } else if (child instanceof Element) {
          visitElement(child, block, foreign);
        }
      }
    };

    const visitElement = (child: Element, block: Element | null, foreign: boolean): void => {
      if (child.matches(SKIPPED)) {
        // "_" keeps the "s" in "<code>get</code>s" from being read as a word.
        if (!child.matches(INVISIBLE)) append(block, child.matches(OPAQUE) ? '_' : ' ');
      } else if (child.tagName === 'BR') {
        append(block, '\n');
        if (open && open.text.length > LONG_BLOCK) open = null;
      } else if (INLINE_BOXES.has(child.tagName)) {
        append(block, ' ');
      } else if (isInline(child)) {
        const lang = child.getAttribute('lang');
        visit(child, block, lang ? !isEnglish(lang) : foreign);
      } else if (child.tagName !== 'WBR') {
        open = null;
        if (deep) visit(child, child, false);
        open = null;
      }
    };

    visit(root, owner, false);
  }
}
