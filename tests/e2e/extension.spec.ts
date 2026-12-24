// Runs the built extension; needs `npm run build` first.
import { resolve } from 'node:path';
import { type BrowserContext, chromium, expect, test as base } from '@playwright/test';
import { FIXTURE, ORIGINAL } from './fixture.ts';

// The clipboard API needs a secure origin, which plain http only is on localhost.
const PAGE = 'http://localhost/';

const test = base.extend<{ context: BrowserContext; extensionId: string }>({
  context: async ({}, use) => {
    const path = resolve('.output/chrome-mv3');
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      args: [`--disable-extensions-except=${path}`, `--load-extension=${path}`],
    });
    await context.route(`${PAGE}**`, (route) => route.fulfill({ contentType: 'text/html', body: FIXTURE }));
    await use(context);
    await context.close();
  },
  extensionId: async ({ context }, use) => {
    const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
    await use(new URL(worker.url()).host);
  },
});

test('respells a page and reacts to the popup', async ({ context, extensionId }) => {
  const page = await context.newPage();
  await page.goto(PAGE);
  const words = page.locator('#en cyren-w');
  await expect(words.filter({ hasText: 'large' })).toHaveAttribute('data-cyren', 'лардж');
  await expect(words.filter({ hasText: 'The' })).toHaveCount(0);

  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.locator('#minMatch').fill('71');
  await expect(popup.locator('#minMatchValue')).toHaveText('71 %');
  await expect(words.filter({ hasText: 'The' })).toHaveAttribute('data-cyren', 'Ва');

  await popup.locator('#dialect').selectOption('en-gb');
  await expect(words.filter({ hasText: 'large' })).toHaveAttribute('data-cyren', 'ладж');

  await popup.locator('summary').click();
  await expect(popup.locator('#part-code')).not.toBeChecked();
  await popup.locator('#part-code').check();
  await expect(page.locator('#code cyren-w').first()).toBeAttached();
  await popup.locator('#part-links').uncheck();
  await expect(page.locator('#inline a cyren-w')).toHaveCount(0);
  await expect(page.locator('#inline cyren-w').first()).toBeAttached();
  await popup.reload();
  await expect(popup.locator('#part-code')).toBeChecked();
  await expect(popup.locator('#part-links')).not.toBeChecked();

  // What does not concern the page leaves it alone.
  await words.first().evaluate((w) => w.setAttribute('data-mark', ''));
  await popup.locator('#showIpa').uncheck();
  await page.waitForTimeout(500);
  await expect(page.locator('#en cyren-w[data-mark]')).toHaveCount(1);

  await popup.locator('#enabled').uncheck();
  await expect(page.locator('cyren-t')).toHaveCount(0);
  await expect(page.locator('#en')).toHaveText(ORIGINAL);
});

test('a real copy holds the original as text and visible as rich text', async ({ context }) => {
  test.skip(!process.env.CI, 'would overwrite the clipboard of the machine it runs on');
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: PAGE });
  const page = await context.newPage();
  await page.goto(PAGE);
  await expect(page.locator('#en cyren-w').first()).toBeAttached();
  await page.evaluate(() => getSelection()!.selectAllChildren(document.querySelector('#en')!));
  await page.keyboard.press('ControlOrMeta+C');
  const [text, html] = await page.evaluate(async () => {
    const [item] = await navigator.clipboard.read();
    const get = async (type: string) => (await item!.getType(type)).text();
    return [await get('text/plain'), await get('text/html')];
  });
  expect(text).toBe(ORIGINAL);
  expect(html).not.toMatch(/font-size:\s*0/);
  expect(html).not.toMatch(/cyren-/);
});
