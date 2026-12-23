import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { build } from 'esbuild';
import { FIXTURE, ORIGINAL } from './fixture.ts';

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
let script: string;

test.beforeAll(async () => {
  const result = await build({
    entryPoints: ['tests/e2e/harness.ts'], bundle: true, write: false, format: 'iife', target: 'es2022',
  });
  script = result.outputFiles[0]!.text;
});

test.beforeEach(async ({ page }) => {
  await page.setContent(FIXTURE);
  await page.addStyleTag({ content: read('src/dom/page.css') });
  await page.addScriptTag({ content: script });
  await page.evaluate((tsv) => window.startRespeller(tsv), read('public/dict/en-us.tsv'));
});

const shown = (page: Page, selector: string) =>
  page.locator(`${selector} cyren-w`).evaluateAll((all) => all.map((w) => (w as HTMLElement).dataset.cyren));

test('respells English and nothing else', async ({ page }) => {
  expect(await shown(page, '#en')).toContain('лардж');
  expect(await shown(page, '#inline a')).toEqual(['симпал', 'линк']);
  for (const id of ['#de', '#code', '#input']) expect(await shown(page, id)).toEqual([]);
});

test('takes the space of the respelling, not of the original', async ({ page }) => {
  const word = page.locator('#en cyren-w').first();
  expect((await word.boundingBox())!.width).toBeGreaterThan(20);
  expect((await word.locator('cyren-o').boundingBox())?.width ?? 0).toBe(0);
});

test('selection, innerText and textContent give the original', async ({ page }) => {
  const texts = await page.evaluate(() => {
    const p = document.querySelector<HTMLElement>('#en')!;
    getSelection()!.selectAllChildren(p);
    return [getSelection()!.toString(), p.innerText, p.textContent];
  });
  expect(texts).toEqual([ORIGINAL, ORIGINAL, ORIGINAL]);
  await expect(page.locator('#en cyren-w[data-selected]').first()).toBeAttached();
});

test('unstyles the page while the browser collects a copy', async ({ page }) => {
  const sizes = await page.evaluate(async () => {
    const source = document.querySelector('#en cyren-o')!;
    const size = () => getComputedStyle(source).fontSize;
    const before = size();
    document.dispatchEvent(new Event('copy'));
    const during = size();
    await new Promise((resolve) => setTimeout(resolve, 20));
    return [before, during, size()];
  });
  expect(sizes).toEqual(['0px', '16px', '0px']);
});

test('shows the original word in a bubble on hover', async ({ page }) => {
  await page.locator('#en cyren-w', { hasText: 'large' }).hover();
  const tip = page.locator('cyren-tip .box');
  await expect(tip).toBeVisible();
  await expect(tip).toHaveText('large/lˈɑːɹdʒ/');
  await page.mouse.move(1, 1);
  await expect(tip).toBeHidden();
});

test('follows text the page adds, changes or removes', async ({ page }) => {
  const live = page.locator('#live');
  await page.evaluate(() => {
    const text = document.createTextNode('This is a new line of text for you.');
    document.querySelector('#live')!.append(text, document.createElement('hr'));
    Object.assign(window, { text });
  });
  await expect(live.locator('cyren-w').first()).toBeAttached();

  // Frameworks keep a reference to their text node and write to it later.
  await page.evaluate(() => { (window as unknown as { text: Text }).text.data = 'And now it is a big dog.'; });
  await expect(live.locator('cyren-w', { hasText: 'dog' })).toBeAttached();
  expect(await live.evaluate((e) => e.textContent)).toBe('And now it is a big dog.');

  await page.evaluate(() => (window as unknown as { text: Text }).text.remove());
  await expect(live).toHaveText('');
});

test('stopping restores the page exactly', async ({ page }) => {
  const original = await page.evaluate((html) => new DOMParser().parseFromString(html, 'text/html').querySelector('#inline')!.innerHTML, FIXTURE);
  await page.evaluate(() => window.respeller.stop());
  expect(await page.locator('#inline').innerHTML()).toBe(original);
  expect(await page.locator('#en').innerHTML()).toBe(ORIGINAL);
});
