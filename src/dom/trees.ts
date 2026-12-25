/** A document or a shadow root. Nodes of different trees cannot see each other through the usual DOM methods. */
export type Tree = Document | ShadowRoot;
/** What can hold text: text directly in a shadow root has no parent element. */
export type Holder = Element | ShadowRoot;

// By type and not by class, as a frame has classes of its own.
const isElement = (node: Node): node is Element => node.nodeType === Node.ELEMENT_NODE;
export const isShadowRoot = (node: Node | null): node is ShadowRoot => node?.nodeType === Node.DOCUMENT_FRAGMENT_NODE && 'host' in node;

/** The parent as the page shows it: a shadow root lies in its host. */
export const parentOf = (node: Node): Node | null => (isShadowRoot(node) ? node.host : node.parentNode);

/** Like `closest()`, but goes on through the hosts of shadow roots. */
export function closestAcross(node: Node, selector: string): Element | null {
  for (let at: Node | null = node; at; ) {
    const element: Element | null = isElement(at) ? at : at.parentElement;
    const found = element?.closest(selector);
    if (found) return found;
    const root: Node = at.getRootNode();
    at = isShadowRoot(root) ? root.host : null;
  }
  return null;
}

type Point = [node: Node, offset: number];

/** The ends of a selection, `anchor` being the one where it began. */
export interface Ends {
  anchor: Point;
  focus: Point;
  /** The same in the order of the page. */
  start: Point;
  end: Point;
}

/** The plain properties of a selection can name the host of a shadow root in place of the text within. */
export function endsOf(doc: Document, shadows: Iterable<ShadowRoot>): Ends | null {
  const selection = doc.getSelection();
  if (!selection || selection.rangeCount === 0) return null;
  const shadowRoots = [...shadows];
  const range = (shadowRoots.length > 0 && selection.getComposedRanges?.({ shadowRoots })[0]) || selection.getRangeAt(0);
  const start: Point = [range.startContainer, range.startOffset];
  const end: Point = [range.endContainer, range.endOffset];
  if (start[0] === end[0] && start[1] === end[1]) return null;
  const { anchorNode, anchorOffset, focusNode, focusOffset } = selection;
  const backward = shadowRoots.length > 0 && selection.direction
    ? selection.direction === 'backward'
    : anchorNode === end[0] && anchorOffset === end[1] && !(focusNode === end[0] && focusOffset === end[1]);
  return backward ? { anchor: end, focus: start, start, end } : { anchor: start, focus: end, start, end };
}

/** The part of a selection that lies in one tree, as a range cannot span several. */
export function selectedIn(tree: Tree, ends: Pick<Ends, 'start' | 'end'>): Range | null {
  const { start, end } = ends;
  const from = nodeIn(tree, start[0]);
  const to = nodeIn(tree, end[0]);
  const range = tree.ownerDocument?.createRange() ?? (tree as Document).createRange();
  if (!from && !to) {
    if (!isShadowRoot(tree)) return null;
    const around = selectedIn(tree.host.getRootNode() as Tree, ends);
    if (!around?.intersectsNode(tree.host)) return null;
    range.selectNodeContents(tree);
    return range;
  }
  range.selectNodeContents(tree);
  if (from) from === start[0] ? range.setStart(...start) : range.setStartBefore(from);
  if (to) to === end[0] ? range.setEnd(...end) : range.setEndAfter(to);
  return range;
}

/** The node itself or the host around it that is part of the tree. */
function nodeIn(tree: Tree, node: Node): Node | null {
  for (let at: Node | null = node; at; ) {
    const root: Node = at.getRootNode();
    if (root === tree) return at;
    at = isShadowRoot(root) ? root.host : null;
  }
  return null;
}
