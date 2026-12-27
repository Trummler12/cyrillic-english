import { readdirSync, readFileSync } from 'node:fs';
import { type Page, test as base } from '@playwright/test';
import { build } from 'esbuild';
import { FIXTURE } from './fixture.ts';

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

// Parsing all 124,000 entries for every test would take longer than the tests.
const used = new Set(
  readdirSync(new URL('.', import.meta.url)).flatMap((file) => read(`tests/e2e/${file}`).toLowerCase().match(/[a-z]+(?:'[a-z]+)*/g) ?? []),
);
const dictionary = read('public/dict/en-us.tsv').split('\n').filter((line) => used.has(line.split('\t')[0]!)).join('\n');

/** A page with the fixture on which the page layer already runs. */
export const test = base.extend<object, { script: string }>({
  script: [
    async ({}, use) => {
      const result = await build({
        entryPoints: ['tests/e2e/harness.ts'], bundle: true, write: false, format: 'iife', target: 'es2022',
      });
      await use(result.outputFiles[0]!.text);
    },
    { scope: 'worker' },
  ],
  page: async ({ page, script }, use) => {
    await page.setContent(FIXTURE);
    const styles = read('src/styles/page.css');
    await page.addStyleTag({ content: styles });
    await page.addScriptTag({ content: script });
    await page.evaluate(([tsv, css]) => window.startRespeller(tsv!, css!), [dictionary, styles]);
    await use(page);
  },
});

export const shown = (page: Page, selector: string) =>
  page.locator(`${selector} cyren-w`).evaluateAll((all) => all.map((w) => (w as HTMLElement).dataset.cyren));

/** The original words that are shown respelled. */
export const respelled = (page: Page, selector: string) =>
  page.locator(`${selector} cyren-w`).evaluateAll((all) => all.map((w) => w.textContent));
