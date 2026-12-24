// Runs the built extension; needs `npm run build` first.
import { resolve } from 'node:path';
import { type BrowserContext, chromium, expect, type Page, test as base } from '@playwright/test';
import { FIXTURE, ORIGINAL } from './fixture.ts';

// The clipboard API needs a secure origin, which plain http only is on localhost.
const PAGE = 'http://localhost/';

/** The few parts of the extension API that the tests call themselves. */
declare const chrome: {
  storage: { local: { get(): Promise<object>; set(items: object): Promise<void> } };
  action: { getTitle(details: object): Promise<string>; setIcon(details: object): Promise<void> };
};

const test = base.extend<{ context: BrowserContext; extensionId: string }>({
  context: async ({}, use) => {
    const path = resolve('.output/chrome-mv3');
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      args: ['--lang=en', `--disable-extensions-except=${path}`, `--load-extension=${path}`],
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

  await popup.locator('#enabled').click();
  await expect(popup.locator('#enabled')).toHaveAttribute('aria-checked', 'false');
  const worker = context.serviceWorkers()[0]!;
  await expect.poll(() => worker.evaluate(() => chrome.action.getTitle({}))).toBe('Cyrillic English (inactive)');
  await expect(page.locator('cyren-t')).toHaveCount(0);
  await expect(page.locator('#en')).toHaveText(ORIGINAL);
});

/** Opens the popup as it shows for a page: that tab stays the active one. */
async function popupFor(page: Page, extensionId: string): Promise<Page> {
  const popup = await page.context().newPage();
  await page.bringToFront();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  return popup;
}

const stored = (popup: Page) => popup.evaluate(() => chrome.storage.local.get());

test('leaves out a page or a whole site', async ({ context, extensionId }) => {
  const page = await context.newPage();
  await page.goto(`${PAGE}a?b=1`);
  const words = page.locator('cyren-w');
  await expect(words.first()).toBeAttached();

  const popup = await popupFor(page, extensionId);
  const here = popup.locator('#here');
  await expect(popup.locator('#here-title')).toHaveText('localhost');
  await expect(here).toHaveValue('');
  await here.selectOption('page');
  await expect(words).toHaveCount(0);
  expect(await stored(popup)).toEqual({ excluded: ['localhost/a?b=1'] });

  // The site goes on to another address without loading a page.
  await page.evaluate(() => history.pushState(null, '', '/c'));
  await expect(words.first()).toBeAttached();
  await page.evaluate(() => history.back());
  await expect(words).toHaveCount(0);

  await here.selectOption('site');
  await page.evaluate(() => history.forward());
  await page.waitForTimeout(500);
  await expect(words).toHaveCount(0);
  expect(await stored(popup)).toEqual({ excluded: ['localhost'] });
  await here.selectOption('');
  await expect(words.first()).toBeAttached();
});

test('keeps hosts that were paused before pages could be left out', async ({ context, extensionId }) => {
  const page = await context.newPage();
  await page.goto(PAGE);
  await expect(page.locator('cyren-w').first()).toBeAttached();
  const popup = await popupFor(page, extensionId);
  await popup.evaluate(() => chrome.storage.local.set({ pausedHosts: ['localhost', 'www.example.com'] }));
  await expect(page.locator('cyren-w')).toHaveCount(0);
  await popup.reload();
  await expect(popup.locator('#here')).toHaveValue('site');
  await popup.locator('#here').selectOption('');
  await expect(page.locator('cyren-w').first()).toBeAttached();
  expect(await stored(popup)).toEqual({ excluded: ['example.com'] });
});

test('the list of excluded sites and pages', async ({ context, extensionId }) => {
  const page = await context.newPage();
  await page.goto(PAGE);
  await expect(page.locator('cyren-w').first()).toBeAttached();
  const options = await context.newPage();
  await options.goto(`chrome-extension://${extensionId}/options.html`);
  const names = options.locator('#entries span');
  const address = options.locator('#address');
  await expect(options.locator('#empty')).toBeVisible();

  const add = async (text: string, site = false) => {
    await options.locator('#add').click();
    await expect(address).toBeFocused();
    await address.fill(text);
    if (site) await options.locator('[value="site"]').check();
    await address.press('Enter');
  };
  await add('nonsense');
  await expect(options.locator('#error')).not.toBeEmpty();
  await address.fill('localhost');
  await expect(options.locator('#error')).toBeEmpty();
  await expect(options.locator('#reach')).toBeHidden();
  await address.press('Enter');
  await expect(names).toHaveText(['localhost']);
  await expect(page.locator('cyren-w')).toHaveCount(0);

  await add('https://www.example.com/ä?b#c');
  await add('https://www.example.com/a', true);
  await expect(names).toHaveText(['example.com', 'example.com/ä?b', 'localhost']);
  await add('EXAMPLE.com');
  await expect(options.locator('#error')).toContainText('example.com');
  await address.press('Escape');
  await expect(options.locator('#form')).toBeHidden();

  await options.locator('#entries button').last().click();
  await expect(names).toHaveText(['example.com', 'example.com/ä?b']);
  await expect(options.locator('#entries button').last()).toBeFocused();
  await expect(page.locator('cyren-w').first()).toBeAttached();
  // A change made elsewhere shows up too.
  await options.evaluate(() => chrome.storage.local.set({ excluded: [] }));
  await expect(options.locator('#empty')).toBeVisible();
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
