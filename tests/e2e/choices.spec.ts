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
  for (const file of ['base', 'lists', 'sliders']) {
    await page.addStyleTag({ content: readFileSync(`src/styles/${file}.css`, 'utf8') });
  }
  await page.addScriptTag({ content: script });
});

test('folds everything after the third entry once there are more than four', async ({ page }) => {
  await page.evaluate(() => window.showList(['a', 'b', 'c', 'd'], ['a', 'b', 'c', 'd', 'e', 'f']));
  const rows = page.locator('li:visible .name');
  const more = page.locator('.more');
  await expect(rows).toHaveText(['a:', 'b:', 'c:', 'd:']);
  await expect(more).toBeHidden();

  // An entry just added must not vanish behind the fold.
  await page.locator('.add').click();
  await page.locator('.offers [data-id="e"]').click();
  await expect(rows).toHaveText(['a:', 'b:', 'c:', 'd:', 'e:']);
  await expect(more).toHaveText('show less');
  await more.click();
  await expect(rows).toHaveText(['a:', 'b:', 'c:']);
  await expect(more).toHaveText('show more');
  await more.click();
  await expect(rows).toHaveCount(5);
  await expect(page.locator('.offers button:disabled')).toHaveText(['a', 'b', 'c', 'd', 'e']);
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
  await expect(page.locator('.hint').first()).toBeHidden();
  await remove.first().click();
  expect(await page.evaluate(() => window.saved)).toEqual(['b off']);
  await expect(page.locator('.hint').first()).toBeVisible();
  await expect(remove).toBeFocused();
  await remove.click();
  await expect(page.locator('.add')).toBeFocused();
});

test('a double click removes one entry', async ({ page }) => {
  await page.evaluate(() => window.showList(['a', 'b', 'c'], ['a', 'b', 'c']));
  await page.locator('li').first().hover();
  await page.locator('.remove').first().dblclick();
  await expect(page.locator('.name')).toHaveText(['b:', 'c:']);
});

test('entries of a later version are hidden but saved along', async ({ page }) => {
  await page.evaluate(() => window.showList(['a', 'later', 'b'], ['a', 'b', 'c']));
  await expect(page.locator('.name')).toHaveText(['a:', 'b:']);
  await page.locator('[type="checkbox"]').last().uncheck();
  expect(await page.evaluate(() => window.saved)).toEqual(['a', 'later', 'b off']);
  await page.locator('.add').click();
  await page.locator('.offers [data-id="c"]').click();
  await page.locator('.remove').nth(1).focus();
  await page.keyboard.press('Enter');
  expect(await page.evaluate(() => window.saved)).toEqual(['a', 'later', 'c']);
  await expect(page.locator('.remove').nth(1)).toBeFocused();
});

test('long texts are shortened only where the space ends', async ({ page }) => {
  const long = 'a name that is far too long for the width of the popup';
  await page.addStyleTag({ content: 'body { width: 20rem; }' });
  const names = ['short', long, 'plain', `plain ${long}`];
  await page.evaluate((all) => window.showList(all, [...all, 'left to add'], '+ add something with a longer text'), names);
  // The colon stays outside the part that is shortened, and is only there in front of a variant.
  await expect(page.locator('.name')).toHaveText(['short:', `${long}:`, 'plain', `plain ${long}`]);
  const cut = await page.locator('.name > span').evaluateAll((all) => all.map((e) => e.scrollWidth > e.clientWidth));
  expect(cut).toEqual([false, true, false, true]);

  const overlaps = await page.locator('.choice').evaluateAll((rows) => rows.flatMap((row) => {
    const boxes = [...row.children].map((e) => e.getBoundingClientRect());
    const end = row.getBoundingClientRect().right;
    return boxes.filter((box, i) => box.right > (boxes[i + 1]?.left ?? end) + 0.5);
  }));
  expect(overlaps).toEqual([]);
  // The button for adding grows with its text, but not out of its container.
  const width = async () => (await page.locator('.add').boundingBox())!.width;
  const natural = await width();
  const text = await page.locator('.add').evaluate((e) => {
    const pen = document.createElement('canvas').getContext('2d')!;
    pen.font = getComputedStyle(e).font;
    return pen.measureText('+ add something with a longer text').width;
  });
  expect(natural).toBeGreaterThan(text);
  await page.addStyleTag({ content: 'body { width: 10rem; }' });
  expect(await width()).toBeLessThan(natural);
  const right = await page.locator('.add').evaluate((e) => e.getBoundingClientRect().right - document.body.getBoundingClientRect().right);
  expect(right).toBeLessThanOrEqual(0.5);
});

test('goes to the next offer that begins with the letter typed', async ({ page }) => {
  await page.evaluate(() => window.showList(['pear'], ['apple', 'pear', 'plum', 'éclair', 'peach']));
  await page.locator('.add').click();
  const focused = page.locator('.offers button:focus');
  await page.keyboard.press('p');
  await expect(focused).toHaveText('peach');
  await page.keyboard.press('p');
  // "Pear" is in the list already.
  await expect(focused).toHaveText('plum');
  await page.keyboard.press('p');
  await expect(focused).toHaveText('peach');
  // Accents do not matter.
  await page.keyboard.press('e');
  await expect(focused).toHaveText('éclair');
  await page.keyboard.press('x');
  await expect(focused).toHaveText('éclair');
});
