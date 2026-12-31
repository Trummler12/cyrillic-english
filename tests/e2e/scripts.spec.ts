import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { build } from 'esbuild';
import { matchesOf, parseSample, shares } from '../../src/engine/coverage.ts';
import { cyrillicRussian } from '../../src/engine/packs/cyrillic-russian.ts';
import type { Grapheme } from '../../src/engine/script-pack.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';
import { defaultMatchOf } from '../../src/shared/catalog.ts';
import { DEFAULT_MATCH } from '../../src/shared/config.ts';
import { tooClose } from './targets.ts';
import { greek, hiragana } from './trial-packs.ts';

const read = (path: string) => readFileSync(path, 'utf8');
let script = '';
test.beforeAll(async () => {
  const result = await build({
    entryPoints: ['tests/e2e/scripts-harness.ts'], bundle: true, write: false, format: 'iife', target: 'es2022',
  });
  script = result.outputFiles[0]!.text;
});
test.beforeEach(async ({ page }) => {
  await page.setContent('<!doctype html><body></body>');
  for (const file of ['base', 'lists', 'sliders', 'popup']) {
    await page.addStyleTag({ content: read(`src/styles/${file}.css`) });
  }
  await page.addScriptTag({ content: script });
  await page.evaluate(
    ([us, gb]) => window.showSettings({ 'en-us': us!, 'en-gb': gb! }, { 'en-us/russian': 90, 'en-us/modern': 80 }),
    [read('public/sample/en-us.tsv'), read('public/sample/en-gb.tsv')],
  );
});

const row = (page: Page, id: string) => page.locator(`#scripts li[data-id="${id}"]`);
const add = async (page: Page, list: string, id: string) => {
  await page.locator(`${list} .add`).click();
  await page.locator(`${list} .offers [data-id="${id}"]`).click();
};
const marks = (page: Page, id: string) => row(page, id).locator('.mark').evaluateAll((all) => all.map((mark) => (mark as HTMLElement).title));

test('every language and dialect has its own minimum for a script', async ({ page }) => {
  const greekRow = row(page, 'Greek');
  await expect(greekRow.locator('.settings')).toHaveAttribute('aria-label', 'Settings for Greek: ≥ 80 %');
  await greekRow.locator('.settings').click();
  await expect(greekRow.locator('[type="range"]')).toHaveCount(1);
  await add(page, '#languages', 'Scots');
  // The panel stays open and gets the second slider.
  await expect(greekRow.locator('[type="range"]')).toHaveCount(2);
  // The value is right above its own slider, over the name of the language.
  await greekRow.locator('[type="range"]').last().hover();
  await expect(greekRow.locator('.value:visible')).toHaveText('≥ 85 %');
  const [bubble, slider] = [await greekRow.locator('.value:visible').boundingBox(), await greekRow.locator('[type="range"]').last().boundingBox()];
  expect(Math.abs(slider!.y - bubble!.y - bubble!.height)).toBeLessThan(8);
  await expect(greekRow.locator('.settings')).toHaveAttribute('aria-label', 'Settings for Greek: ≥ 80–85 %');
  await greekRow.locator('[type="range"]').last().fill('72');
  await expect(greekRow.locator('.settings')).toHaveAttribute('aria-label', 'Settings for Greek: ≥ 72–80 %');
  expect(await page.evaluate(() => window.state.matches)).toEqual({ 'en-us/russian': 90, 'en-us/modern': 80, 'en-gb/modern': 72 });
  await page.locator('#languages select').first().selectOption('en-gb');
  await expect(greekRow.locator('.settings')).toHaveAttribute('aria-label', 'Settings for Greek: ≥ 72 %');
  await page.locator('#languages select').first().selectOption('en-us');
  await expect(greekRow.locator('.settings')).toHaveAttribute('aria-label', 'Settings for Greek: ≥ 72–80 %');
});

test('a language can be left out of a script', async ({ page }) => {
  const greekRow = row(page, 'Greek');
  const settings = greekRow.locator('.settings');
  await settings.click();
  // With one language there is no choice to make.
  await expect(greekRow.locator('.pair')).toBeHidden();
  await add(page, '#languages', 'Scots');
  const boxes = greekRow.locator('.pair input');
  await expect(boxes).toHaveCount(2);
  await expect(settings).toHaveAttribute('aria-label', 'Settings for Greek: ≥ 80–85 %');
  const height = (await greekRow.boundingBox())!.height;

  await page.getByRole('checkbox', { name: 'English (en-us) in Greek' }).uncheck();
  await expect(settings).toHaveAttribute('aria-label', 'Settings for Greek: ≥ 85 %');
  expect(await page.evaluate(() => window.state.off)).toEqual(['English/Greek']);
  await expect(greekRow.locator('.control').first()).toHaveAttribute('inert', '');
  // Its slider has nothing to compare, and nothing moves.
  await expect(greekRow.locator('.control').first().locator('.mark')).toHaveCount(0);
  expect((await greekRow.boundingBox())!.height).toBe(height);
  await boxes.last().uncheck();
  await expect(settings).toHaveAttribute('aria-label', 'Settings for Greek: –');
  await boxes.first().check();
  await expect(settings).toHaveAttribute('aria-label', 'Settings for Greek: ≥ 80 %');
  await expect(greekRow.locator('.control').first().locator('.mark')).not.toHaveCount(0);

  // A language in its own script keeps the box, even as the only one.
  await page.locator('#languages li').first().hover();
  await page.locator('#languages .remove').first().click();
  await expect(boxes).toHaveCount(1);
  await expect(boxes).toBeVisible();
});

test('the mark for the default follows the variant', async ({ page }) => {
  const cyrillic = row(page, 'Cyrillic');
  await cyrillic.locator('.settings').click();
  // The first variant of the harness is not in the catalog.
  await expect(cyrillic.locator('.default')).toHaveAttribute('title', `Default: ≥ ${DEFAULT_MATCH} %`);
  await cyrillic.locator('select').selectOption('greek-modern');
  await expect(cyrillic.locator('.default')).toHaveAttribute('title', `Default: ≥ ${defaultMatchOf('en-us', 'greek-modern')} %`);
  await cyrillic.locator('.default').click();
  await expect(cyrillic.locator('[type="range"]').first()).toHaveValue(String(defaultMatchOf('en-us', 'greek-modern')));
});

test('a mark sets the slider to where both scripts get as many words', async ({ page }) => {
  const kana = row(page, 'Kana');
  await kana.locator('.settings').click();
  await row(page, 'Greek').locator('.settings').click();
  const mark = row(page, 'Greek').locator('.mark');
  await expect(mark).toHaveCount(1);
  const [value] = /^\d+/.exec((await marks(page, 'Greek'))[0]!)!;
  await mark.click();
  await expect(row(page, 'Greek').locator('[type="range"]')).toHaveValue(value);
  await expect.poll(async () => (await marks(page, 'Kana')).join()).toContain('Greek');

  // Worked out again from scratch: Greek and Kana now get about the same.
  const { matches, scripts } = await page.evaluate(() => window.state);
  const sample = parseSample(read('public/sample/en-us.tsv'));
  const graphemes: Record<string, Grapheme[]> = { russian: cyrillicRussian.graphemes, modern: greek, hiragana };
  const layers = scripts.map(({ variant }) => ({
    matches: matchesOf(sample, createTransliterator({ ...cyrillicRussian, follows: [], graphemes: graphemes[variant]! })),
    min: matches[`en-us/${variant}`] ?? 85,
  }));
  const sharesAt = (min: number) => shares(sample.weights, layers.map((layer, i) => (i === 1 ? { ...layer, min } : layer)));
  const [, first, second] = sharesAt(layers[1]!.min);
  expect(first).toBeGreaterThan(0.01);
  // Of the points that are as good as the best one, give or take 1 %, it is the highest.
  const gaps = Array.from({ length: 26 }, (_, i) => sharesAt(70 + i)).map(([, greeks, kanas]) => Math.abs(greeks! - kanas!));
  expect(Math.abs(first! - second!)).toBeLessThanOrEqual(Math.min(...gaps) + 0.01);
  expect(Math.abs(first! - second!)).toBeLessThan(0.03);
  // A script that is off takes no words and has nothing to compare.
  await row(page, 'Greek').locator('[type="checkbox"]').uncheck();
  await expect(row(page, 'Greek').locator('.mark')).toHaveCount(0);
});

test('marks stay, whatever the slider is on, and nothing moves', async ({ page }) => {
  for (const id of ['Kana', 'Greek']) await row(page, id).locator('.settings').click();
  const [greekSlider, kanaSlider] = [row(page, 'Greek'), row(page, 'Kana')].map((r) => r.locator('[type="range"]'));
  await expect(row(page, 'Greek').locator('.mark')).toHaveCount(1);
  const heights = new Set<number>();
  const [at] = /^\d+/.exec((await marks(page, 'Greek'))[0]!)!;
  for (const step of [-1, 0, 1]) {
    await greekSlider!.fill(String(Number(at) + step));
    await expect.poll(() => marks(page, 'Greek')).toEqual([`${at} %: as many as Kana`]);
    await page.waitForTimeout(200);
    if (step === 0) expect((await marks(page, 'Kana')).join()).toContain('Greek');
    heights.add((await row(page, 'Kana').boundingBox())!.height);
  }
  expect(heights.size).toBe(1);
  // The value above the thumb leaves the mark uncovered.
  await greekSlider!.fill(at);
  await greekSlider!.hover();
  const [value, mark] = [await row(page, 'Greek').locator('.value:visible').boundingBox(), await row(page, 'Greek').locator('.mark').boundingBox()];
  expect(value!.y + value!.height).toBeLessThanOrEqual(mark!.y + 0.5);
  await expect(kanaSlider!).toBeVisible();
});

test('a mark has the colour of the script it stands for', async ({ page }) => {
  await row(page, 'Greek').locator('.settings').click();
  const mark = row(page, 'Greek').locator('.mark');
  const colours = () => mark.locator('span').evaluate((e) => [getComputedStyle(e).backgroundColor, getComputedStyle(e.closest('.panel')!).color]);
  await expect(mark).toHaveCount(1);
  const [plain, text] = await colours();
  expect(plain).toBe(text);
  await page.getByRole('button', { name: 'Colors' }).click();
  await row(page, 'Kana').locator('.hue').fill('120');
  await row(page, 'Greek').locator('.hue').fill('300');
  await expect.poll(async () => (await colours())[0]).toBe('oklch(0.62 0.2 120)');
  // Without strength, the words have no colour either.
  await row(page, 'Kana').locator('.strength').fill('0');
  await expect.poll(async () => (await colours())[0]).toBe(text);
});

test('marks at the same place are one with a part for each', async ({ page }) => {
  // Both speak the same dialect here, so what they compare to is the same.
  await add(page, '#languages', 'Scots');
  await add(page, '#languages', 'Welsh');
  const cyrillic = row(page, 'Cyrillic');
  await cyrillic.locator('.settings').click();
  const mark = cyrillic.locator('.control').first().locator('.mark', { has: page.locator('span:nth-child(2)') });
  await expect(mark).toHaveCount(1);
  await expect(mark).toHaveAttribute('title', /Scots.*, Welsh/);
  await expect(mark.locator('span')).toHaveCount(2);
  // Each part takes a click.
  const box = (await mark.boundingBox())!;
  const slider = cyrillic.locator('[type="range"]').first();
  const at = /^\d+/.exec((await mark.getAttribute('title'))!)![0];
  for (const side of [0.3, 0.7]) {
    await slider.fill('70');
    await page.mouse.click(box.x + side * box.width, box.y + 2);
    await expect(slider).toHaveValue(at);
  }
});

test('an explanation is given once, by the first script that is open', async ({ page }) => {
  await page.evaluate(() => document.body.classList.add('hints'));
  const shown = page.locator('.on-marks:visible');
  await row(page, 'Kana').locator('.settings').click();
  await expect(shown).toHaveCount(1);
  await row(page, 'Greek').locator('.settings').click();
  await expect(shown).toHaveCount(1);
  await expect(row(page, 'Greek').locator('.on-marks')).toBeVisible();
  await row(page, 'Greek').locator('.settings').click();
  await expect(row(page, 'Kana').locator('.on-marks')).toBeVisible();
  await page.getByRole('button', { name: 'Colors' }).click();
  await expect(page.locator('.on-colors:visible')).toHaveCount(1);
  await expect(row(page, 'Cyrillic').locator('.on-colors')).toBeVisible();
});

test('which script wins is only told on demand, and if there are several', async ({ page }) => {
  const text = page.getByText('The topmost one wins.');
  await expect(text).toBeHidden();
  await page.evaluate(() => document.body.classList.add('hints'));
  await expect(text).toBeVisible();
  for (const id of ['Cyrillic', 'Greek']) {
    await row(page, id).hover();
    await row(page, id).locator('.remove').click();
  }
  await expect(text).toBeHidden();
});

test('an arrow only shows while its control is right above', async ({ page }) => {
  await page.evaluate(() => document.body.classList.add('hints'));
  const arrow = page.locator('#scripts .below-control');
  const distance = async () => (await arrow.boundingBox())!.y - await row(page, 'Kana').locator('.settings').evaluate((e) => e.getBoundingClientRect().bottom);
  await expect(arrow).toBeVisible();
  expect(await distance()).toBeLessThan(12);
  const colors = page.getByRole('button', { name: 'Colors' });
  await colors.click();
  await expect(arrow).toBeHidden();
  await colors.click();
  await expect(arrow).toBeVisible();

  const boxes = page.locator('#scripts .choice [type="checkbox"]');
  for (const box of await boxes.all()) await box.uncheck();
  await expect(arrow).toBeHidden();
  await boxes.last().check();
  await expect(arrow).toBeVisible();

  // The colours of a single script are part of its settings, and folded with them.
  for (const id of ['Cyrillic', 'Greek']) {
    await row(page, id).hover();
    await row(page, id).locator('.remove').click();
  }
  await expect(arrow).toBeVisible();
  await row(page, 'Kana').hover();
  await row(page, 'Kana').locator('.remove').click();
  await expect(arrow).toBeHidden();
});

test('everything to click on is large enough or has enough space around it', async ({ page }) => {
  await row(page, 'Greek').locator('.settings').click();
  await page.getByRole('button', { name: 'Colors' }).click();
  expect(await tooClose(page)).toEqual([]);
  await page.getByRole('button', { name: 'Rearrange' }).click();
  expect(await tooClose(page)).toEqual([]);
  await page.evaluate(() => document.body.classList.add('hints'));
  await expect(row(page, 'Greek').locator('.help').first()).toBeVisible();
  expect(await tooClose(page)).toEqual([]);
});

test('a small line shows where a slider started', async ({ page }) => {
  await row(page, 'Greek').locator('.settings').click();
  const slider = row(page, 'Greek').locator('[type="range"]');
  const mark = row(page, 'Greek').getByTitle('Default: ≥ 85 %');
  const [line, track] = [(await mark.boundingBox())!, (await slider.boundingBox())!];
  expect(line.y).toBeGreaterThan(track.y + track.height / 2);
  expect(line.width).toBeGreaterThan(18);
  await mark.click();
  await expect(slider).toHaveValue('85');
});

test('scripts can be put in another order', async ({ page }) => {
  await page.getByRole('button', { name: 'Rearrange' }).click();
  await expect(page.locator('#scripts .remove')).toHaveCount(0);
  const order = () => page.evaluate(() => window.state.scripts.map(({ id }) => id));
  const up = row(page, 'Kana').locator('.up');
  await up.click();
  expect(await order()).toEqual(['Cyrillic', 'Kana', 'Greek']);
  await expect(up).toBeFocused();
  await up.press('Enter');
  expect(await order()).toEqual(['Kana', 'Cyrillic', 'Greek']);
  // At the top there is no further up, so the focus goes to the other button.
  await expect(up).toBeDisabled();
  await expect(row(page, 'Kana').locator('.down')).toBeFocused();
  // Nothing moves when the arrows replace the "×".
  const places = () => page.locator('#scripts .choice, #scripts .name, #scripts :is(.move, .remove)').evaluateAll((all) => all.map((element) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    return [x, y, width, height].map(Math.round);
  }));
  const arranged = await places();
  await page.getByRole('button', { name: 'Rearrange' }).click();
  await expect(page.locator('#scripts .remove')).toHaveCount(3);
  expect(await places()).toEqual(arranged);
});

test('a double click on an arrow moves a script by one place', async ({ page }) => {
  await page.getByRole('button', { name: 'Rearrange' }).click();
  await row(page, 'Kana').locator('.up').dblclick();
  expect(await page.evaluate(() => window.state.scripts.map(({ id }) => id))).toEqual(['Cyrillic', 'Kana', 'Greek']);
});

test('languages are put in another order by the button of the scripts', async ({ page }) => {
  for (const id of ['Scots', 'Welsh']) await add(page, '#languages', id);
  await row(page, 'Greek').locator('.settings').click();
  const button = page.getByRole('button', { name: 'Rearrange' });
  await expect(button).toHaveCount(1);
  await button.click();
  await expect(page.locator('#languages .remove, #scripts .remove')).toHaveCount(0);
  const up = page.locator('#languages li[data-id="Welsh"] .up');
  await up.click();
  await expect(up).toBeFocused();
  const order = () => page.evaluate(() => [window.state.languages, window.state.scripts].map((all) => all.map(({ id }) => id).join()));
  expect(await order()).toEqual(['English,Welsh,Scots', 'Cyrillic,Greek,Kana']);
  // The sliders of a script stand in the same order.
  await expect(row(page, 'Greek').locator('.pair')).toHaveText(['English (en-us)', 'Welsh (en-gb)', 'Scots (en-gb)']);
  await button.click();
  await expect(page.locator('#languages .remove')).toHaveCount(3);
});

test('the button to rearrange is there as long as either list has something to arrange', async ({ page }) => {
  const button = page.getByRole('button', { name: 'Rearrange' });
  const hint = page.getByText('The topmost one wins.');
  await page.evaluate(() => document.body.classList.add('hints'));
  await expect(hint).toBeVisible();
  for (const id of ['Greek', 'Kana']) {
    await expect(button).toBeVisible();
    await row(page, id).hover();
    await row(page, id).locator('.remove').click();
  }
  await expect(button).toBeHidden();
  await add(page, '#languages', 'Scots');
  await button.click();
  await expect(page.locator('#languages .move')).toHaveCount(2);
  // A single script has no order, nor anything that would explain it.
  await expect(page.locator('#scripts .move')).toHaveCount(0);
  await expect(hint).toBeHidden();
});

test('the open sliders go away with the last language', async ({ page }) => {
  const greekRow = row(page, 'Greek');
  await greekRow.locator('.settings').click();
  await page.locator('#languages .choice').hover();
  await page.locator('#languages .remove').click();
  await expect(greekRow.locator('.panel')).toBeHidden();
  await expect(greekRow.locator('.settings')).toBeDisabled();
});

test('warns of scripts that look like one in the list', async ({ page }) => {
  await page.locator('#scripts .add').click();
  const offer = (id: string) => page.locator(`#scripts .offers [data-id="${id}"]`);
  await expect(offer('Coptic')).toHaveClass('close');
  await expect(offer('Coptic')).toHaveAttribute('title', 'looks like Greek');
  await expect(offer('Hangul')).not.toHaveAttribute('title');
  await expect(offer('Greek')).toBeDisabled();
  await expect(offer('Coptic')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(offer('Coptic')).toBeHidden();
  await expect(page.locator('#scripts .add')).toBeFocused();
});

test('every script has its own colour', async ({ page }) => {
  await page.getByRole('button', { name: 'Colors' }).click();
  const hues = await page.locator('.hue').evaluateAll((all) => all.map((input) => (input as HTMLInputElement).value));
  expect(new Set(hues).size).toBe(3);
  await row(page, 'Greek').locator('.hue').fill('120');
  expect(await page.evaluate(() => window.state.scripts.map(({ tint }) => tint ?? null))).toEqual([null, { hue: 120, strength: 35 }, null]);
  await page.getByRole('button', { name: 'Colors' }).click();
  await expect(page.locator('.hue')).toHaveCount(0);
});

test('the colour of a single script is one of its settings', async ({ page }) => {
  for (const id of ['Kana', 'Greek']) {
    await row(page, id).hover();
    await row(page, id).locator('.remove').click();
  }
  const colors = page.getByRole('button', { name: 'Colors' });
  await expect(colors).toBeHidden();
  await expect(page.locator('.hue')).toBeHidden();
  await row(page, 'Cyrillic').locator('.settings').click();
  await expect(page.locator('.hue')).toBeVisible();
  // With a second one there is something to compare, so all colours are set in one place.
  await add(page, '#scripts', 'Greek');
  await expect(page.locator('.hue')).toHaveCount(0);
  await colors.click();
  await expect(page.locator('.hue:visible')).toHaveCount(2);
});
