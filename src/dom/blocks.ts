import { isSkipped, type Scope } from './parts.ts';
import { closestAcross, type Holder, isShadowRoot, parentOf } from './trees.ts';

/** Skipped elements that leave no trace in the text around them. */
const INVISIBLE = 'script, style, noscript, template, cyren-t';
/** Skipped elements with text, which can be a part of the word next to them. */
const OPAQUE = 'code, kbd, samp, var, math, ruby, [role="code"], [contenteditable], [role="textbox"], [translate="no"], .notranslate';

const INLINE = new Set(
  'A ABBR B BDI BDO CITE CODE DEL DFN EM FONT I INS KBD LABEL MARK Q S SAMP SMALL SPAN STRONG SUB SUP TIME U VAR'.split(' '),
);
const INLINE_BOXES = new Set('IMG PICTURE VIDEO AUDIO EMBED METER PROGRESS'.split(' '));

/** From this length on, a block is cut at its next line break, so that no single one blocks the page. */
const LONG_BLOCK = 4000;

export interface Piece {
  node: Text;
  text: string;
  /** Where the piece begins in the text of its block. */
  start: number;
  /** Counts for the sentence but is shown as it is, as the user wants. */
  kept: boolean;
  /** The language that the page declares for a part of a sentence. Where the sentence is in another one, the part is shown as it is. */
  lang: string | null;
}

/** Text that a reader sees as one run. */
export interface Block {
  element: Holder;
  text: string;
  pieces: Piece[];
}

/** "en" for "en-GB"; empty where a page says that it does not know. Norwegian pages say either "no" or "nb". */
const languageIn = (lang: string): string => lang.toLowerCase().split(/[-_]/)[0]!.replace(/^nb$/, 'no');

export function declaredLanguage(element: Holder): string | null {
  const lang = closestAcross(element, '[lang]')?.getAttribute('lang');
  return lang ? languageIn(lang) : null;
}

function isInline(element: Element): boolean {
  if (!INLINE.has(element.tagName)) return false;
  // Menus often lay out links as boxes of their own. A float can be the first letter of a word.
  const { display, cssFloat } = getComputedStyle(element);
  return cssFloat !== 'none' || !/^(?:block|flex|grid|table|list-item|flow-root)/.test(display);
}

const isHolder = (node: Node | null): node is Holder => node instanceof Element || isShadowRoot(node);

function blockOf(node: Node): Holder | null {
  let holder = node.parentNode;
  while (holder instanceof Element && isHolder(holder.parentNode) && isInline(holder)) holder = holder.parentNode;
  return isHolder(holder) ? holder : null;
}

/** What turns up while a page is read. */
export interface Findings {
  /** A shadow root, before its text is read. */
  shadow(root: ShadowRoot): void;
  /** An element that may get a shadow root later, which no observer reports. */
  possibleHost(element: Element): void;
}

/**
 * Collects the text around changed nodes. An element brings everything inside it;
 * a text node or inline element brings the block it is part of, because a
 * sentence can only be judged as a whole.
 */
export function collectBlocks(changed: Iterable<Node>, textOf: (node: Text) => string, scope: Scope, findings: Findings): Block[] {
  const whole = new Set<Holder>();
  const own = new Set<Holder>();
  for (const node of changed) {
    if (!node.isConnected) continue;
    if (isHolder(node)) whole.add(node);
    if (!isHolder(node) || (node instanceof Element && isInline(node))) {
      const block = blockOf(node);
      if (block) own.add(block);
    }
  }
  const covered = (node: Node | null): boolean => {
    for (let n = node; n; n = parentOf(n)) if (whole.has(n as Holder)) return true;
    return false;
  };

  const blocks: Block[] = [];
  for (const root of [...whole]) {
    if (isSkipped(root, scope) || covered(parentOf(root))) continue;
    if (isShadowRoot(root)) enter(root);
    else walk(root, isInline(root) ? null : root, true);
  }
  for (const root of own) if (!isSkipped(root, scope) && !covered(root)) walk(root, root, false);
  return blocks;

  function enter(root: ShadowRoot): void {
    findings.shadow(root);
    walk(root, root, true);
  }

  /** Without an owner, text that belongs to a block outside the root is left out. */
  function walk(root: Holder, owner: Holder | null, deep: boolean): void {
    let open: Block | null = null;
    const shadows: ShadowRoot[] = [];

    const append = (element: Holder | null, text: string): Block | null => {
      if (!element) return null;
      if (open?.element !== element) blocks.push((open = { element, text: '', pieces: [] }));
      open!.text += text;
      return open;
    };

    const visit = (parent: Holder, block: Holder | null, lang: string | null, kept: boolean): void => {
      for (let child = parent.firstChild; child; child = child.nextSibling) {
        if (child instanceof Text) {
          const text = textOf(child);
          if (text === '') continue;
          const start = open?.element === block ? open!.text.length : 0;
          append(block, text)?.pieces.push({ node: child, text, start, kept, lang });
        } else if (child instanceof Element) {
          visitElement(child, block, lang, kept || child.matches(scope.kept));
        }
      }
    };

    const visitElement = (child: Element, block: Holder | null, lang: string | null, kept: boolean): void => {
      if (child.matches(scope.skipped)) {
        // "_" keeps the "s" in "<code>get</code>s" from being read as a word.
        if (!child.matches(INVISIBLE)) append(block, child.matches(OPAQUE) ? '_' : ' ');
        return;
      }
      lookInside(child);
      if (child.tagName === 'BR') {
        append(block, '\n');
        if (open && open.text.length > LONG_BLOCK) open = null;
      } else if (INLINE_BOXES.has(child.tagName)) {
        append(block, ' ');
      } else if (child instanceof HTMLSlotElement && isShadowRoot(child.getRootNode()) && child.assignedNodes().length > 0) {
        // What is shown here belongs to the page outside and is read there. It can be part of a word, unless it is an icon.
        append(block, child.assignedNodes({ flatten: true }).some((node) => node.textContent?.trim()) ? '_' : ' ');
      } else if (isInline(child)) {
        const own = child.getAttribute('lang');
        visit(child, block, own ? languageIn(own) : lang, kept);
      } else if (child.tagName !== 'WBR') {
        open = null;
        if (deep) visit(child, child, null, kept);
        open = null;
      }
    };

    const lookInside = (element: Element): void => {
      if (element.shadowRoot) shadows.push(element.shadowRoot);
      else if (element.tagName.includes('-')) findings.possibleHost(element);
    };

    if (deep && root instanceof Element) lookInside(root);
    visit(root, owner, null, closestAcross(root, scope.kept) !== null);
    // The text of a component stands apart from that around it.
    if (deep) shadows.forEach(enter);
  }
}
