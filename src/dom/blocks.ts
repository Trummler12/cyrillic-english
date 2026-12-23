const SKIPPED =
  'script, style, noscript, template, textarea, input, select, option, code, pre, kbd, samp, var, math, svg, canvas, iframe, object, ruby, [contenteditable]:not([contenteditable="false"]), [translate="no"], .notranslate, cyren-t, cyren-tip';

const INLINE = new Set(
  'A ABBR B BDI BDO CITE DEL DFN EM FONT I INS LABEL MARK Q S SMALL SPAN STRONG SUB SUP TIME U'.split(' '),
);

/** Text nodes that a reader sees as one run of text. */
export interface Block {
  element: Element;
  nodes: Text[];
}

function blockOf(node: Node): Element | null {
  let element = node.parentElement;
  while (element && INLINE.has(element.tagName) && element.parentElement) element = element.parentElement;
  return element;
}

export function collectBlocks(root: Node): Block[] {
  const start = root instanceof Element ? root : root.parentElement;
  if (!start || start.closest(SKIPPED)) return [];

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, (node) => {
    if (node instanceof Element) return node.matches(SKIPPED) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP;
    return /[A-Za-z]/.test(node.nodeValue ?? '') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
  });

  const blocks: Block[] = [];
  const add = (node: Text): void => {
    const element = blockOf(node);
    if (!element) return;
    const last = blocks.at(-1);
    if (last?.element === element) last.nodes.push(node);
    else blocks.push({ element, nodes: [node] });
  };

  // A TreeWalker never visits its own root, which may be the text node itself.
  if (root instanceof Text) add(root);
  while (walker.nextNode()) add(walker.currentNode as Text);
  return blocks;
}

export function declaresEnglish(element: Element): boolean {
  const lang = element.closest('[lang]')?.getAttribute('lang') ?? '';
  return /^en\b/i.test(lang);
}
