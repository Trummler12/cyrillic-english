import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { build } from 'esbuild';
import { matchesOf, parseSample, shares } from '../../src/engine/coverage.ts';
import { cyrillicRussian } from '../../src/engine/packs/cyrillic-russian.ts';
import type { Grapheme } from '../../src/engine/script-pack.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';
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
  for (const file of ['src/ui/base.css', 'src/ui/choices.css', 'entrypoints/popup/style.css']) {
    await page.addStyleTag({ content: read(file) });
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
  const [, first, second] = shares(sample.weights, scripts.map(({ variant }) => ({
    matches: matchesOf(sample, createTransliterator({ ...cyrillicRussian, graphemes: graphemes[variant]! })),
    min: matches[`en-us/${variant}`] ?? 85,
  })));
  expect(first).toBeGreaterThan(0.01);
  expect(Math.abs(first! - second!)).toBeLessThan(0.02);
  // A script that is off takes no words and has nothing to compare.
  await row(page, 'Greek').locator('[type="checkbox"]').uncheck();
  await expect(row(page, 'Greek').locator('.mark')).toHaveCount(0);
});

test('everything to click on is large enough or has enough space around it', async ({ page }) => {
  await row(page, 'Greek').locator('.settings').click();
  await page.getByRole('button', { name: 'Colors' }).click();
  // The rule of WCAG 2.2 (2.5.8). The marks are left out, as the slider does the same.
  const tooClose = () => page.evaluate(() => {
    const LEAST = 24;
    const targets = [...document.querySelectorAll('button:not(.mark), select, input')]
      .map((element) => ({ name: `${element.className || element.tagName} ${(element as HTMLElement).ariaLabel ?? ''}`, box: element.getBoundingClientRect() }))
      .filter(({ box }) => box.width > 0);
    const isSmall = ({ box }: (typeof targets)[number]) => Math.min(box.width, box.height) < LEAST - 0.1;
    return targets.filter(isSmall).flatMap((target) => {
      const [x, y] = [target.box.x + target.box.width / 2, target.box.y + target.box.height / 2];
      return targets.filter((other) => {
        if (other === target) return false;
        const { left, right, top, bottom } = other.box;
        const [dx, dy] = isSmall(other)
          ? [(left + right) / 2 - x, (top + bottom) / 2 - y]
          : [Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom)];
        return Math.hypot(dx, dy) < (isSmall(other) ? LEAST : LEAST / 2) - 0.1;
      }).map((other) => `${target.name} / ${other.name}`);
    });
  });
  expect(await tooClose()).toEqual([]);
  await page.getByRole('button', { name: 'Rearrange' }).click();
  expect(await tooClose()).toEqual([]);
});

test('a small line shows where a slider started', async ({ page }) => {
  await row(page, 'Greek').locator('.settings').click();
  const slider = row(page, 'Greek').locator('[type="range"]');
  const mark = row(page, 'Greek').getByTitle('Default: ≥ 85 %');
  const [line, track] = [(await mark.boundingBox())!, (await slider.boundingBox())!];
  expect(line.y).toBeGreaterThan(track.y + track.height / 2);
  // A click on the slider right above the line sets it back.
  await slider.click({ position: { x: line.x + line.width / 2 - track.x, y: track.height / 2 } });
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
  // The names do not move when the arrows replace the "×".
  const left = async () => (await row(page, 'Greek').locator('.name').boundingBox())!.x;
  const arranged = await left();
  await page.getByRole('button', { name: 'Rearrange' }).click();
  expect(Math.abs(await left() - arranged)).toBeLessThan(1);
});

test('a double click on an arrow moves a script by one place', async ({ page }) => {
  await page.getByRole('button', { name: 'Rearrange' }).click();
  await row(page, 'Kana').locator('.up').dblclick();
  expect(await page.evaluate(() => window.state.scripts.map(({ id }) => id))).toEqual(['Cyrillic', 'Kana', 'Greek']);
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
