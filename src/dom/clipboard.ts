/**
 * Writes to the clipboard from a content script. Pages without https lack the clipboard API, and
 * frames may be kept from it. The older way needs a click a moment ago, such as the one that opened the menu.
 */
export async function copyText(doc: Document, text: string): Promise<void> {
  try {
    await doc.defaultView!.navigator.clipboard.writeText(text);
  } catch {
    const onCopy = (event: ClipboardEvent): void => {
      event.preventDefault();
      // Neither the page nor the renderer has to do with this one.
      event.stopImmediatePropagation();
      event.clipboardData!.setData('text/plain', text);
    };
    doc.defaultView!.addEventListener('copy', onCopy, { capture: true, once: true });
    const done = doc.execCommand('copy');
    doc.defaultView!.removeEventListener('copy', onCopy, { capture: true });
    if (!done) console.warn('Cyrillic English: the browser did not let the text be copied');
  }
}
