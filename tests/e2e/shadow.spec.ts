import { expect, type Page } from '@playwright/test';
import { shown, test } from './setup.ts';

const TEXT = 'The large model can speak good English, and we like a big test.';

/** Puts an element with a shadow root into the page. */
const build = (page: Page, html: string, light = '') =>
  page.evaluate(([inner, outer]) => {
    const host = document.createElement('my-card');
    host.id = 'host';
    host.innerHTML = outer!;
    host.attachShadow({ mode: 'open' }).innerHTML = inner!;
    document.querySelector('#live')!.append(host);
  }, [html, light]);

const wordsIn = (page: Page) => page.locator('#host cyren-w');

test('respells text in a shadow root, and hides the original there', async ({ page }) => {
  await build(page, `<p>${TEXT}</p>`);
  await expect(wordsIn(page).filter({ hasText: 'large' })).toHaveAttribute('data-cyren', 'лардж');
  expect(await wordsIn(page).first().locator('cyren-o').evaluate((o) => getComputedStyle(o).fontSize)).toBe('0px');
  expect(await wordsIn(page).first().evaluate((w) => getComputedStyle(w, '::before').content)).toContain('"');
});

test('reads text directly in a shadow root together with its inline elements', async ({ page }) => {
  await build(page, 'The large model can speak <b>good</b> English, and we like it.');
  await expect(wordsIn(page).filter({ hasText: 'good' })).toHaveCount(1);
  expect(await page.locator('#host').evaluate((h) => h.shadowRoot!.textContent)).toBe('The large model can speak good English, and we like it.');
});

test('reads text shown through a slot once, where it belongs', async ({ page }) => {
  await build(page, '<h2>This is the large title of it</h2><slot>There is nothing good in here</slot>', `<p>${TEXT}</p>`);
  await expect(page.locator('#host > p cyren-w').first()).toBeAttached();
  await expect(page.locator('#host h2 cyren-w').first()).toBeAttached();
  await expect(page.locator('#host slot cyren-w')).toHaveCount(0);
});

test('reads a word right after an icon in a slot, but not one that goes on in a slot', async ({ page }) => {
  await build(page, '<p><slot name="icon"></slot>Good test for this and that</p><p><slot name="end"></slot>large is the end of a word</p>', '<svg slot="icon"></svg><i slot="end">en</i>');
  await expect(wordsIn(page).filter({ hasText: 'Good' })).toHaveCount(1);
  await expect(wordsIn(page).filter({ hasText: 'large' })).toHaveCount(0);
});

test('shows a component at once that replaces an equal one', async ({ page }) => {
  await build(page, `<p>${TEXT}</p>`);
  await expect(wordsIn(page).first()).toBeAttached();
  const count = await page.evaluate(async (text) => {
    const host = document.createElement('my-card');
    host.attachShadow({ mode: 'open' }).innerHTML = `<p>${text}</p>`;
    document.querySelector('#host')!.replaceWith(host);
    await new Promise((resolve) => requestAnimationFrame(resolve));
    return host.shadowRoot!.querySelectorAll('cyren-w').length;
  }, TEXT);
  expect(count).toBeGreaterThan(0);
});

test('reads shadow roots in shadow roots', async ({ page }) => {
  await build(page, '<div><my-inner id="inner"></my-inner></div>');
  await page.locator('#inner').evaluate((e, text) => { e.attachShadow({ mode: 'open' }).innerHTML = `<p>${text}</p>`; }, TEXT);
  await expect(page.locator('#inner cyren-w').first()).toBeAttached();
});

test('notices a shadow root that comes later, and changes in it', async ({ page }) => {
  await page.evaluate(() => { document.querySelector('#live')!.innerHTML = '<my-late id="host"></my-late>'; });
  await page.waitForTimeout(600);
  await page.locator('#host').evaluate((e, text) => { e.attachShadow({ mode: 'open' }).innerHTML = `<p>${text}</p>`; }, TEXT);
  await expect(wordsIn(page).first()).toBeAttached();
  await page.locator('#host').evaluate((e) => { e.shadowRoot!.querySelector('p')!.firstChild!.nodeValue = 'This is a good day for all of us.'; });
  await expect(wordsIn(page).filter({ hasText: 'good' })).toHaveCount(1);
  await expect(wordsIn(page).filter({ hasText: 'large' })).toHaveCount(0);
});

test('leaves out what an element around the shadow root excludes', async ({ page }) => {
  await page.evaluate(() => document.querySelector('#live')!.setAttribute('translate', 'no'));
  await build(page, `<p>${TEXT}</p>`);
  await page.waitForTimeout(800);
  await expect(wordsIn(page)).toHaveCount(0);
  await page.evaluate(() => document.querySelector('#live')!.removeAttribute('translate'));
  await expect(wordsIn(page).first()).toBeAttached();
  await page.evaluate(() => document.querySelector('#live')!.setAttribute('translate', 'no'));
  await expect(wordsIn(page)).toHaveCount(0);
});

test('gives a removed component its text back, and respells it when it returns', async ({ page }) => {
  await build(page, `<p>${TEXT}</p>`);
  await expect(wordsIn(page).first()).toBeAttached();
  const left = await page.evaluate(async () => {
    const host = document.querySelector('#host')!;
    host.remove();
    await new Promise((resolve) => setTimeout(resolve, 0));
    (window as any).kept = host;
    return [host.shadowRoot!.innerHTML, host.shadowRoot!.adoptedStyleSheets.length];
  });
  expect(left).toEqual([`<p>${TEXT}</p>`, 0]);
  await page.evaluate(() => document.querySelector('#live')!.append((window as any).kept));
  await expect(wordsIn(page).first()).toBeAttached();
});

test('leaves nothing behind in a shadow root when it stops', async ({ page }) => {
  await build(page, `<p>${TEXT}</p>`);
  await expect(wordsIn(page).first()).toBeAttached();
  await page.evaluate(() => { window.respeller.stop(); });
  expect(await page.locator('#host').evaluate((h) => [h.shadowRoot!.innerHTML, h.shadowRoot!.adoptedStyleSheets.length])).toEqual([`<p>${TEXT}</p>`, 0]);
});

test('works where style sheets cannot be shared', async ({ page }) => {
  await page.evaluate(() => {
    window.respeller.stop();
    Object.defineProperty(ShadowRoot.prototype, 'adoptedStyleSheets', { get() { throw new Error('Not here'); } });
    void window.startAgain();
  });
  await build(page, '<svg></svg>');
  await page.waitForTimeout(500);
  // Nothing was respelled in this one yet when it leaves.
  await page.evaluate(() => document.querySelector('#host')!.remove());
  await build(page, `<p>${TEXT}</p>`);
  await expect(wordsIn(page).first()).toBeAttached();
  expect(await wordsIn(page).first().locator('cyren-o').evaluate((o) => getComputedStyle(o).fontSize)).toBe('0px');
  await page.evaluate(() => { window.respeller.stop(); });
  expect(await page.locator('#host').evaluate((h) => h.shadowRoot!.innerHTML)).toBe(`<p>${TEXT}</p>`);
});

test('shows the bubble in a shadow root, also for text directly in it and for slotted text', async ({ page }) => {
  await build(page, `${TEXT}<p>This is a good day for it.</p><slot></slot>`, 'We can speak about the simple test here.');
  for (const word of ['large', 'good', 'simple']) {
    await page.locator('#host cyren-w').filter({ hasText: word }).first().hover({ force: true });
    await expect(page.locator('cyren-tip .box > div').first()).toHaveText(word);
  }
  await page.locator('#host cyren-w').filter({ hasText: 'large' }).hover({ force: true });
  await expect(page.locator('cyren-tip .box > div').first()).toHaveText('large');
  await page.evaluate(() => { document.querySelector('#host')!.shadowRoot!.innerHTML = ''; });
  await expect(page.locator('cyren-tip')).toHaveCount(0);
});

test('marks selected words in a shadow root and copies the original', async ({ page }) => {
  await build(page, `<p id="inside">${TEXT}</p>`);
  await expect(wordsIn(page).first()).toBeAttached();
  const select = (from: string) => page.evaluate((selector) => {
    const inside = document.querySelector('#host')!.shadowRoot!.querySelector('#inside')!;
    const start = selector ? document.querySelector(selector)! : inside;
    getSelection()!.setBaseAndExtent(start, 0, inside, inside.childNodes.length);
  }, from);
  await select('');
  const all = (await shown(page, '#host')).length;
  await expect(page.locator('#host cyren-w[data-selected]')).toHaveCount(all);
  await expect(page.locator('#en cyren-w[data-selected]')).toHaveCount(0);

  const during = await page.evaluate(async () => {
    const root = document.querySelector('#host')!.shadowRoot!;
    let html = '';
    document.addEventListener('copy', () => { html = root.innerHTML; }, { once: true });
    document.dispatchEvent(new ClipboardEvent('copy'));
    await new Promise((resolve) => setTimeout(resolve, 20));
    return [html, root.querySelectorAll('cyren-w').length, getSelection()!.toString().trim()];
  });
  expect(during).toEqual([`<p id="inside">${TEXT}</p>`, all, TEXT]);

  await select('#en');
  await expect(page.locator('#en cyren-w:not([data-selected])')).toHaveCount(0);
  await expect(page.locator('#host cyren-w[data-selected]')).toHaveCount(all);
});

test('leaves a page alone that is edited as a whole', async ({ page }) => {
  await expect(page.locator('#en cyren-w').first()).toBeAttached();
  await page.evaluate(() => { document.designMode = 'on'; });
  await page.locator('#en').click();
  await expect(page.locator('cyren-w')).toHaveCount(0);
  await page.evaluate((text) => { document.querySelector('#live')!.innerHTML = `<p>${text}</p>`; }, TEXT);
  await page.waitForTimeout(800);
  await expect(page.locator('cyren-w')).toHaveCount(0);
});
