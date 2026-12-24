import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { build } from 'esbuild';

let script = '';
test.beforeAll(async () => {
  const result = await build({
    entryPoints: ['tests/e2e/choices-harness.ts'], bundle: true, write: false, format: 'iife', target: 'es2022',
  });
  script = result.outputFiles[0]!.text;
});
test.beforeEach(async ({ page }) => {
  await page.setContent('<!doctype html><body></body>');
  for (const file of ['base', 'choices']) {
    await page.addStyleTag({ content: readFileSync(`src/ui/${file}.css`, 'utf8') });
  }
  await page.addScriptTag({ content: script });
});

test('folds everything after the third entry once there are more than four', async ({ page }) => {
  await page.evaluate(() => window.showList(['a', 'b', 'c', 'd'], ['a', 'b', 'c', 'd', 'e', 'f']));
  const rows = page.locator('li:visible .choice > span');
  const more = page.locator('.more');
  await expect(rows).toHaveText(['a:', 'b:', 'c:', 'd:']);
  await expect(more).toBeHidden();

  // An entry just added must not vanish behind the fold.
  await page.locator('.add').selectOption('e');
  await expect(rows).toHaveText(['a:', 'b:', 'c:', 'd:', 'e:']);
  await expect(more).toHaveText('show less');
  await more.click();
  await expect(rows).toHaveText(['a:', 'b:', 'c:']);
  await expect(more).toHaveText('show more');
  await more.click();
  await expect(rows).toHaveCount(5);
  await expect(page.locator('.add option:disabled')).toHaveText(['a', 'b', 'c', 'd', 'e']);
});

test('removing shows on hover, saves, and keeps the keyboard focus in the list', async ({ page }) => {
  await page.evaluate(() => window.showList(['a', 'b'], ['a', 'b']));
  const remove = page.locator('.remove');
  await page.mouse.move(0, 400);
  await expect(remove.first()).toHaveCSS('opacity', '0');
  await page.locator('li').first().hover();
  await expect(remove.first()).toHaveCSS('opacity', '1');
  await expect(remove.last()).toHaveCSS('opacity', '0');

  await page.locator('[type="checkbox"]').last().uncheck();
  expect(await page.evaluate(() => window.saved)).toEqual(['a', 'b off']);
  await expect(page.locator('.hint')).toBeHidden();
  await remove.first().click();
  expect(await page.evaluate(() => window.saved)).toEqual(['b off']);
  await expect(page.locator('.hint')).toBeVisible();
  await expect(remove).toBeFocused();
  await remove.click();
  await expect(page.locator('.add')).toBeFocused();
});
