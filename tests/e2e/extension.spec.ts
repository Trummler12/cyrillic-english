// Runs the built extension; needs `npm run build` first.
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { type BrowserContext, chromium, expect, type Page, test as base } from '@playwright/test';
import { FIXTURE, ORIGINAL } from './fixture.ts';
import { type Dialect, defaultMatchOf, languageOf, LANGUAGES, SCRIPTS, type ScriptVariant } from '../../src/shared/catalog.ts';
import { tooClose } from './targets.ts';

// The clipboard API needs a secure origin, which plain http only is on localhost.
const PAGE = 'http://localhost/';

/** The few parts of the extension API that the tests call themselves. */
declare const chrome: {
  storage: { sync: { get(): Promise<Record<string, any>>; set(items: object): Promise<void> }; local: { get(): Promise<object>; set(items: object): Promise<void>; remove(key: string): Promise<void> } };
  i18n: { getMessage(key: string, values?: string | string[]): string };
  tabs: { query(filter: object): Promise<object[]> };
  contextMenus: { onClicked: { dispatch(info: object, tab: object | undefined): void } };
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
    // The introduction opens once the extension is installed, and would come in between.
    const introduction = () => context.pages().find((page) => page.url().endsWith('/welcome.html'));
    await expect.poll(introduction, { timeout: 15_000 }).toBeTruthy();
    await introduction()!.close();
    await use(context);
    await context.close();
  },
  extensionId: async ({ context }, use) => {
    const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
    await use(new URL(worker.url()).host);
  },
});

test('respells every language, also in paragraphs without a Latin letter', async ({ context, extensionId }) => {
  const texts = {
    'en-us': 'The large model can speak good English, and we like it.', 'de-de': 'Der gute Hund ist nicht im Haus, und wir haben ihn gesehen.',
    'it-it': 'Il gatto è nella casa e non vuole uscire con noi.', 'es-es': 'El gato está en la casa y no quiere salir con nosotros.',
    'fr-fr': 'Le chat est dans la maison et il ne veut pas sortir avec nous.', 'pt-br': 'O gato está na casa e não quer sair com a gente.',
    'nl-nl': 'De kat is in het huis en hij wil niet met ons naar buiten.', 'pl-pl': 'Kot jest w domu i nie chce wyjść na dwór, bo jest zimno.',
    'cs-cz': 'Kočka je v domě a nechce jít ven, protože je tam zima.', 'hu-hu': 'A macska a házban van, és nem akar kimenni, mert hideg van.',
    'ru-ru': 'Кошка в доме, и она не хочет идти на улицу, потому что там холодно.', 'uk-ua': 'Кішка в хаті, і вона не хоче йти на вулицю, бо там холодно.',
    'el-gr': 'Η γάτα είναι στο σπίτι και δεν θέλει να βγει έξω.', 'fi-fi': 'Kissa on talossa eikä se halua mennä ulos, koska siellä on kylmä.',
    'tr-tr': 'Kedi evde ve dışarı çıkmak istemiyor, çünkü orada hava çok soğuk.', 'bg-bg': 'Котката е в къщата и не иска да излезе, защото навън е студено.',
    'ro-ro': 'Pisica este în casă și nu vrea să iasă, pentru că afară este frig.', 'sk-sk': 'Mačka je v dome a nechce ísť von, pretože je tam zima.',
    'hr-hr': 'Mačka je u kući i ne želi izaći, jer je vani jako hladno.', 'id-id': 'Kucing itu ada di rumah dan tidak mau keluar karena dingin.',
    'ca-es': 'El gat és a la casa i no vol sortir amb nosaltres.', 'sv-se': 'Katten är i huset och vill inte gå ut, för det är kallt.',
    'sr-rs': 'Мачка је у кући и не жели да изађе, јер је напољу веома хладно.',
    'mk-mk': 'Мачката е во куќата и не сака да излезе, бидејќи надвор е многу студено.',
    'nb-no': 'Katten er i huset og vil ikke gå ut, fordi det er kaldt.',
  };
  await context.route(`${PAGE}all`, (route) => route.fulfill({ contentType: 'text/html; charset=utf-8',
    body: `<!doctype html><html><body>${Object.entries(texts).map(([id, text]) => `<p lang="${id.slice(0, 2)}">${text}</p>`).join('')}</body></html>` }));
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.evaluate((dialects) => chrome.storage.sync.set({
    languages: dialects.map(([id, variant]) => ({ id, variant, on: true })), scripts: [{ id: 'kana', variant: 'kana-katakana', on: true }],
  }), Object.keys(texts).map((variant) => [languageOf(variant as Dialect), variant] as const));
  const page = await context.newPage();
  await page.goto(`${PAGE}all`);
  const without = () => page.locator('p').evaluateAll((all) => all.filter((p) => p.querySelectorAll('cyren-w').length < 3).map((p) => p.getAttribute('lang')));
  await expect.poll(without, { timeout: 20_000 }).toEqual([]);
});

test('Ctrl+F lets the browser find the respelled words', async ({ context }) => {
  const page = await context.newPage();
  await page.goto(PAGE);
  await expect(page.locator('#en cyren-w').first()).toBeAttached();
  await page.keyboard.press('Control+f');
  await expect(page.locator('#en cyren-w[data-findable]').first()).toBeAttached();
  const word = await page.locator('#en cyren-w').first().getAttribute('data-cyren');
  expect(await page.evaluate((text) => (window as unknown as { find(text: string): boolean }).find(text), word!)).toBe(true);
  // The word keeps its colour on the mark, which is dark where the text is light.
  const mark = (color: string) => page.locator('#en').evaluate((p, color) => {
    (p as HTMLElement).style.color = color;
    const pen = document.createElement('canvas').getContext('2d')!;
    pen.fillStyle = getComputedStyle(p, '::search-text').backgroundColor;
    pen.fillRect(0, 0, 1, 1);
    return [...pen.getImageData(0, 0, 1, 1).data];
  }, color);
  const [onLight, onDark] = [await mark('#202122'), await mark('#eaecf0')];
  expect(Math.min(onLight[0]!, onLight[1]!)).toBeGreaterThan(230);
  expect(Math.max(...onDark.slice(0, 3))).toBeLessThan(150);
});

const startOf = (dialect: Dialect, variant: ScriptVariant): string => `≥ ${defaultMatchOf(dialect, variant)} %`;
/** For tests about certain words, which must not depend on where the sliders start. */
async function chooseMatches(context: BrowserContext, matches: Record<string, number>): Promise<void> {
  const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker');
  await worker.evaluate((all) => chrome.storage.sync.set({ matches: all }), matches);
}

test('respells a page and reacts to the popup', async ({ context, extensionId }) => {
  const page = await context.newPage();
  await page.goto(PAGE);
  const words = page.locator('#en cyren-w');
  await expect(words.filter({ hasText: 'large' })).toHaveAttribute('data-cyren', 'лардж');
  await expect(words.filter({ hasText: 'The' })).toHaveCount(0);

  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  const match = popup.locator('#scripts .settings');
  await expect(match).toHaveAttribute('aria-label', new RegExp(startOf('en-us', 'cyrillic-russian')));
  await match.click();
  await popup.locator('#scripts .slider:not(.rare-letters) input').fill('71');
  await expect(match).toHaveAttribute('aria-label', /≥ 71 %/);
  await expect(words.filter({ hasText: 'The' })).toHaveAttribute('data-cyren', 'Де');

  await popup.locator('#languages .choice select').selectOption('en-gb');
  await expect(words.filter({ hasText: 'large' })).toHaveAttribute('data-cyren', 'ладж');

  await popup.locator('#parts-button').click();
  await expect(popup.locator('#part-code')).not.toBeChecked();
  await popup.locator('#part-code').check();
  await expect(page.locator('#code cyren-w').first()).toBeAttached();
  await popup.locator('#part-links').uncheck();
  await expect(page.locator('#inline a cyren-w')).toHaveCount(0);
  await expect(page.locator('#inline cyren-w').first()).toBeAttached();
  await popup.reload();
  await expect(popup.locator('#part-code')).toBeChecked();
  await expect(popup.locator('#part-links')).not.toBeChecked();
  // The minimum was set for the American pronunciation.
  await expect(popup.locator('#languages .choice select')).toHaveValue('en-gb');
  await expect(match).toHaveAttribute('aria-label', new RegExp(startOf('en-gb', 'cyrillic-russian')));
  await popup.locator('#languages .choice select').selectOption('en-us');
  await expect(match).toHaveAttribute('aria-label', /≥ 71 %/);
  await expect(words.filter({ hasText: 'The' })).toHaveAttribute('data-cyren', 'Де');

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
  await expect(popup.locator('.name:has(#site)')).toHaveText('localhost:');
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

test('an entry for a parent domain can only be changed in the list', async ({ context, extensionId }) => {
  await context.route('http://docs.localhost/**', (route) => route.fulfill({ contentType: 'text/html', body: FIXTURE }));
  const page = await context.newPage();
  await page.goto('http://docs.localhost/a');
  await expect(page.locator('cyren-w').first()).toBeAttached();
  const popup = await popupFor(page, extensionId);
  await expect(popup.locator('#here')).toBeEnabled();
  await popup.evaluate(() => chrome.storage.local.set({ excluded: ['localhost'] }));
  await popup.reload();
  await expect(popup.locator('#skipped-by')).toContainText('localhost');
  await expect(popup.locator('#here')).toBeDisabled();
  // An older entry for the subdomain does not change that.
  await popup.evaluate(() => chrome.storage.local.set({ excluded: ['docs.localhost', 'localhost'] }));
  await popup.reload();
  await expect(popup.locator('#skipped-by')).toContainText('localhost');
  await expect(popup.locator('#here')).toBeDisabled();
});

test('leaves out a page reached after a navigation that came to nothing', async ({ context, extensionId }) => {
  await context.route(`${PAGE}nothing`, (route) => route.fulfill({ status: 204 }));
  const page = await context.newPage();
  await page.goto(PAGE);
  const words = page.locator('cyren-w');
  await expect(words.first()).toBeAttached();
  const popup = await popupFor(page, extensionId);
  await popup.evaluate(() => chrome.storage.local.set({ excluded: ['localhost/nothing'] }));
  await page.evaluate(() => { location.href = '/nothing'; });
  await page.waitForTimeout(500);
  await expect(words.first()).toBeAttached();
  await page.evaluate(() => history.pushState(null, '', '/nothing'));
  await expect(words).toHaveCount(0);
});

test('the slider stays below the write limit of the browser and saves its last value', async ({ context, extensionId }) => {
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.evaluate(() => {
    const counter = { writes: 0 };
    Object.assign(window, { counter });
    const { sync } = chrome.storage;
    const set = sync.set.bind(sync);
    sync.set = (items) => { counter.writes++; return set(items); };
  });
  const slider = popup.locator('#scripts .slider:not(.rare-letters) input');
  await popup.locator('#scripts .settings').click();
  await slider.focus();
  for (let i = 0; i < 15; i++) await popup.keyboard.press(i < 10 ? 'ArrowRight' : 'ArrowLeft');
  await expect(popup.locator('#scripts .settings')).toHaveAttribute('aria-label', /≥ 90 %/);
  expect(await popup.evaluate(() => (window as unknown as { counter: { writes: number } }).counter.writes)).toBeLessThan(5);
  // Closing right after the change must not lose it.
  await popup.goto('about:blank');
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await expect(popup.locator('#scripts .settings')).toHaveAttribute('aria-label', /≥ 90 %/);
});

test('a script that loads late or not at first', async ({ context, extensionId }) => {
  const { page, inWorld } = await openWithWorld(context, extensionId);
  // Any word, as not every one is close enough in each script.
  const word = page.locator('#en cyren-w').first();
  await expect(word).toHaveAttribute('data-script', 'cyrillic');
  const choose = (id: string, variant: string) => context.serviceWorkers()[0]!.evaluate(
    (script) => chrome.storage.sync.set({ scripts: [script] }), { id, variant, on: true });
  await inWorld(`{
    const send = chrome.runtime.sendMessage.bind(chrome.runtime);
    let failures = 1;
    chrome.runtime.sendMessage = async (message) => {
      if (message.variant === 'greek-modern' && failures-- > 0) return null;
      if (message.variant === 'kana-katakana') await new Promise((resolve) => setTimeout(resolve, 1500));
      return send(message);
    };
  }`);
  // Asked for again by itself. Until then, the page keeps what it shows.
  await choose('greek', 'greek-modern');
  await page.waitForTimeout(500);
  await expect(word).toHaveAttribute('data-script', 'cyrillic');
  await expect(word).toHaveAttribute('data-script', 'greek');

  // The later choice wins, although the earlier one is answered after it.
  await choose('kana', 'kana-katakana');
  await page.waitForTimeout(500);
  await choose('cyrillic', 'cyrillic-bulgarian');
  await expect(word).toHaveAttribute('data-script', 'cyrillic');
  await page.waitForTimeout(2000);
  await expect(word).toHaveAttribute('data-script', 'cyrillic');
});

test('a change that the browser does not save is told, and goes along with the next one', async ({ context, extensionId }) => {
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.evaluate(() => {
    const { sync } = chrome.storage;
    const set = sync.set.bind(sync);
    let failures = 1;
    sync.set = (items) => (failures-- > 0 ? Promise.reject(new Error('Full')) : set(items));
  });
  const message = popup.locator('#unsaved');
  await expect(message).toBeHidden();
  // Also in a popup that is longer than its window.
  await popup.setViewportSize({ width: 360, height: 480 });
  await popup.locator('#scripts .settings').click();
  await popup.locator('#showIpa').uncheck();
  await expect(message).toBeInViewport({ ratio: 1 });
  await popup.mouse.wheel(0, -2000);
  await expect(message).toBeInViewport({ ratio: 1 });
  await popup.locator('#enabled').click();
  await expect(message).toBeHidden();
  expect(await popup.evaluate(() => chrome.storage.sync.get())).toMatchObject({ showIpa: false, enabled: false });
});

test('a site that the browser does not save is told in the list', async ({ context, extensionId }) => {
  const options = await context.newPage();
  await options.goto(`chrome-extension://${extensionId}/options.html`);
  await options.evaluate(() => {
    const { local } = chrome.storage;
    const set = local.set.bind(local);
    let failures = 1;
    local.set = (items) => (failures-- > 0 ? Promise.reject(new Error('Full')) : set(items));
  });
  await options.locator('#add').click();
  await options.locator('#address').fill('example.com');
  await options.keyboard.press('Enter');
  const status = options.locator('#status');
  await expect(status).toHaveText('The browser did not save the change.');
  // Text meant only for screen readers is one pixel in size, but counts as visible.
  await expect(status).toBeInViewport({ ratio: 1 });
  expect((await status.boundingBox())!.height).toBeGreaterThan(10);

  // The address is still there to try again. Afterwards, the list itself shows what happened.
  await expect(options.locator('#address')).toHaveValue('example.com');
  await options.keyboard.press('Enter');
  await expect(options.locator('#entries')).toContainText('example.com');
  await expect(status).not.toHaveClass(/failed/);
});

test('a failure that is told only after the next change was saved does not matter', async ({ context, extensionId }) => {
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.evaluate(() => {
    const { sync } = chrome.storage;
    const set = sync.set.bind(sync);
    let failures = 1;
    sync.set = (items) => (failures-- > 0 ? new Promise((_, fail) => setTimeout(() => fail(new Error('Full')), 700)) : set(items));
  });
  // Unchecked as well until the settings are loaded.
  await expect(popup.locator('#showIpa')).toBeChecked();
  await popup.locator('#showIpa').uncheck();
  await popup.locator('#enabled').click();
  await popup.waitForTimeout(1200);
  await expect(popup.locator('#unsaved')).toBeHidden();
  expect(await popup.evaluate(() => chrome.storage.sync.get())).toMatchObject({ showIpa: false, enabled: false });
});

test('languages and scripts on offer show their own names', async ({ context, extensionId }) => {
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.locator('#scripts .add').click();
  const offer = (list: string, id: string) => popup.locator(`${list} .offers [data-id="${id}"]`);
  await expect(offer('#scripts', 'georgian').locator('span')).toHaveText(['Georgian', 'ქართული']);
  await expect(offer('#scripts', 'georgian').locator('.own')).toHaveAttribute('lang', 'ka');
  // In one column at the right, and no name is cut off.
  const rights = await popup.locator('#scripts .own').evaluateAll((all) => all.map((e) => Math.round(e.getBoundingClientRect().right)));
  expect(new Set(rights).size).toBe(1);
  expect(await popup.locator('#scripts .offers').evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0);
  await popup.locator('#languages .add').click();
  await expect(offer('#languages', 'de').locator('span')).toHaveText(['German', 'Deutsch']);
  // The same name twice would say nothing. The number of variants shows where there is a choice.
  await expect(offer('#languages', 'en').locator('span')).toHaveText([`English (${LANGUAGES.en!.length})`]);
  await expect(offer('#scripts', 'cyrillic').locator('span')).toHaveText([`Cyrillic (${SCRIPTS.cyrillic!.length})`, 'Кириллица']);
});

test('capitals of a page leave Georgian alone, as its capitals are other letters', async ({ context, extensionId }) => {
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  const page = await context.newPage();
  await page.goto(PAGE);
  await page.addStyleTag({ content: '#en { text-transform: uppercase }' });
  const word = page.locator('#en cyren-w').first();
  const shownAs = () => word.evaluate((e) => `${(e as HTMLElement).dataset.script} ${getComputedStyle(e, '::before').textTransform}`);
  await expect.poll(shownAs).toBe('cyrillic uppercase');
  await popup.evaluate(() => chrome.storage.sync.set({ scripts: [{ id: 'georgian', variant: 'georgian-mkhedruli', on: true }] }));
  await expect.poll(shownAs).toBe('georgian none');
});

test('a language that is left out of a script stays as it is', async ({ context, extensionId }) => {
  await context.route(`${PAGE}both`, (route) => route.fulfill({ contentType: 'text/html', body: `<!doctype html><html lang="en"><body>
    <p id="english">The large model can speak good English, and we like a big test.</p>
    <p id="german">Das ist ein guter Tag, und wir gehen mit der Familie in die Stadt.</p></body></html>` }));
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.evaluate(() => chrome.storage.sync.set({
    languages: [{ id: 'en', variant: 'en-us', on: true }, { id: 'de', variant: 'de-de', on: true }],
    scripts: [{ id: 'cyrillic', variant: 'cyrillic-russian', on: true }, { id: 'greek', variant: 'greek-modern', on: true }],
  }));
  await popup.reload();
  const page = await context.newPage();
  await page.goto(`${PAGE}both`);
  const words = (id: string, script = '') => page.locator(`#${id} cyren-w${script && `[data-script="${script}"]`}`);
  await expect(words('german', 'cyrillic').first()).toBeAttached();
  const leaveOut = async (script: string) => {
    await popup.locator(`#scripts li[data-id="${script}"] .settings`).click();
    await popup.locator(`#scripts li[data-id="${script}"] .pair input`).last().uncheck();
  };
  // The next script takes over.
  await leaveOut('cyrillic');
  await expect(words('german', 'cyrillic')).toHaveCount(0);
  await expect(words('german', 'greek').first()).toBeAttached();
  await leaveOut('greek');
  await expect(words('german')).toHaveCount(0);
  await expect(words('english', 'cyrillic').first()).toBeAttached();
  await popup.reload();
  await popup.locator('#scripts li[data-id="cyrillic"] .settings').click();
  await expect(popup.getByRole('checkbox', { name: 'Respell German in Cyrillic' })).not.toBeChecked();
});

test('the popup tells when no language is left for any script', async ({ context, extensionId }) => {
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.evaluate(() => chrome.storage.sync.set({
    languages: [{ id: 'en', variant: 'en-us', on: true }, { id: 'de', variant: 'de-de', on: true }],
    scripts: [{ id: 'cyrillic', variant: 'cyrillic-russian', on: true }],
    pairs: { 'de/cyrillic': false },
  }));
  await popup.reload();
  const note = popup.locator('#no-pair');
  await expect(popup.locator('#languages li[data-id="de"] input')).toBeChecked();
  await expect(note).toBeHidden();
  // The other language goes, and with it the last pair.
  await popup.locator('#languages li[data-id="en"] input').uncheck();
  await expect(note).toBeVisible();
  await popup.reload();
  await expect(note).toBeVisible();
  await popup.locator('#scripts .settings').click();
  await popup.locator('#scripts .pair input').last().check();
  await expect(note).toBeHidden();
  // The list of languages has a note of its own.
  await popup.locator('#languages li[data-id="de"] input').uncheck();
  await expect(note).toBeHidden();
});

test('the slider for rare letters rests while every language with such letters is left out', async ({ context, extensionId }) => {
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.evaluate(() => chrome.storage.sync.set({
    languages: [{ id: 'en', variant: 'en-us', on: true }, { id: 'fr', variant: 'fr-fr', on: true }],
    scripts: [{ id: 'greek', variant: 'greek-modern', on: true }],
  }));
  await popup.reload();
  // Only French has rare letters to favour in Greek.
  const greek = popup.locator('#scripts li[data-id="greek"]');
  const rare = greek.locator('.rare-letters');
  const french = greek.locator('.pair input').last();
  await greek.locator('.settings').click();
  await greek.locator('.rare').fill('1');
  await expect(rare.locator('.examples')).toContainText('fille');
  await french.uncheck();
  await expect(rare).toHaveAttribute('inert', '');
  await expect(rare.locator('.examples')).toHaveText('');
  await expect.poll(() => popup.evaluate(() => chrome.storage.sync.get())).toMatchObject({ pairs: { 'fr/greek': false }, scripts: [{ rare: 1 }] });
  // Also when the popup opens only now.
  await popup.reload();
  await greek.locator('.settings').click();
  await expect(rare).toHaveAttribute('inert', '');
  await french.check();
  await expect(rare).not.toHaveAttribute('inert', '');
  await expect(rare.locator('.examples')).toContainText('fille');
});

test('a slider that is still held keeps its value when the popup closes', async ({ context, extensionId }) => {
  const address = `chrome-extension://${extensionId}/popup.html`;
  const button = (popup: Page) => popup.locator('#scripts .settings');
  const drag = async (popup: Page, to: 'left' | 'right') => {
    await popup.goto(address);
    await button(popup).click();
    const box = (await popup.locator('#scripts .slider:not(.rare-letters) input').boundingBox())!;
    const middle = box.y + box.height / 2;
    await popup.mouse.move(box.x + box.width / 2, middle);
    await popup.mouse.down();
    // Beyond the end of the slider, and never released.
    await popup.mouse.move(to === 'right' ? box.x + box.width + 200 : 0, middle, { steps: 5 });
    await expect(button(popup)).toHaveAttribute('aria-label', to === 'right' ? /≥ 95 %/ : /≥ 70 %/);
  };
  const first = await context.newPage();
  await drag(first, 'right');
  // At once, before the slider counts as resting.
  await first.goto('about:blank');
  const second = await context.newPage();
  await second.goto(address);
  await expect(button(second)).toHaveAttribute('aria-label', /≥ 95 %/);

  await drag(second, 'left');
  const [worker] = context.serviceWorkers();
  await expect.poll(async () => JSON.stringify(await worker!.evaluate(() => chrome.storage.sync.get()))).toContain('70');
});

/** Opens the test page and gives access to the world of the content script. */
async function openWithWorld(context: BrowserContext, extensionId: string): Promise<{ page: Page; inWorld: (expression: string) => Promise<void> }> {
  const page = await context.newPage();
  const session = await context.newCDPSession(page);
  const worlds: number[] = [];
  session.on('Runtime.executionContextCreated', ({ context: world }) => {
    if (world.origin.startsWith(`chrome-extension://${extensionId}`)) worlds.push(world.id);
  });
  await session.send('Runtime.enable');
  await page.goto(PAGE);
  return { page, inWorld: async (expression) => void (await session.send('Runtime.evaluate', { contextId: worlds.at(-1)!, expression })) };
}

/** Tabs always count as visible in these tests, so the content script is told otherwise. */
const hide = (hidden: boolean): string => `Object.defineProperty(document, 'hidden', { value: ${hidden}, configurable: true });`;
const TELL = "document.dispatchEvent(new Event('visibilitychange'));";
const RETURN = "window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));";

for (const [name, rewritten, back] of [
  ['a tab out of sight takes over new settings once it is looked at', false, TELL],
  ['so does one whose page was written anew by a script', true, TELL],
  ['so does a page that comes back by the back button', false, RETURN],
  ['so does a page that was written anew and comes back by the back button', true, RETURN],
] as const) {
  test(name, async ({ context, extensionId }) => {
    const { page, inWorld } = await openWithWorld(context, extensionId);
    const large = page.locator('#en cyren-w').filter({ hasText: 'large' });
    await expect(large).toHaveAttribute('data-cyren', 'лардж');
    if (rewritten) {
      await page.evaluate((html) => {
        document.open();
        document.write(html);
        document.close();
      }, FIXTURE);
      await expect(large).toHaveAttribute('data-cyren', 'лардж');
    }
    await inWorld(hide(true));

    const seen = await context.newPage();
    await seen.goto(PAGE);
    const popup = await context.newPage();
    await popup.goto(`chrome-extension://${extensionId}/popup.html`);
    await popup.locator('#languages .choice select').selectOption('en-gb');
    await expect(seen.locator('#en cyren-w').filter({ hasText: 'large' })).toHaveAttribute('data-cyren', 'ладж');
    // Long enough for a tab that does not wait.
    await page.waitForTimeout(500);
    await expect(large).toHaveAttribute('data-cyren', 'лардж');
    await inWorld(hide(false) + back);
    await expect(large).toHaveAttribute('data-cyren', 'ладж');
  });
}

test('a slider changes the spelling without going back to English in between', async ({ context, extensionId }) => {
  const page = await context.newPage();
  await page.goto(PAGE);
  const words = page.locator('#en cyren-w');
  await expect(words.filter({ hasText: 'large' })).toHaveAttribute('data-cyren', 'лардж');
  await expect(words.filter({ hasText: 'The' })).toHaveCount(0);
  await page.evaluate(() => {
    const removed: string[] = [];
    Object.assign(window, { removed });
    new MutationObserver(() => {
      if (![...document.querySelectorAll('#en cyren-w')].some((w) => w.textContent === 'large')) removed.push('large');
    }).observe(document, { childList: true, subtree: true });
  });
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.locator('#scripts .settings').click();
  await popup.locator('#scripts .slider:not(.rare-letters) input').fill('71');
  await expect(words.filter({ hasText: 'The' })).toHaveAttribute('data-cyren', 'Де');
  expect(await page.evaluate(() => (window as unknown as { removed: string[] }).removed)).toEqual([]);
});

test('Cyrillic can be switched to Ukrainian', async ({ context, extensionId }) => {
  await chooseMatches(context, { 'en-us/cyrillic-russian': 85, 'en-us/cyrillic-ukrainian': 85 });
  const page = await context.newPage();
  await page.goto(PAGE);
  const good = page.locator('#en cyren-w').filter({ hasText: 'good' }).first();
  await expect(good).toHaveAttribute('data-cyren', 'гуд');
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.locator('#scripts li[data-id="cyrillic"] select').selectOption({ label: 'Ukrainian' });
  await expect(good).toHaveAttribute('data-cyren', 'ґуд');
});

test('German can be added next to English, sentence by sentence', async ({ context, extensionId }) => {
  await chooseMatches(context, { 'en-us/cyrillic-russian': 85, 'de-de/cyrillic-russian': 83 });
  await context.route(`${PAGE}de`, (route) => route.fulfill({ contentType: 'text/html; charset=utf-8', body: `<html lang="de">
    <p id="de">Die Schule in der Strasse ist für alle Kinder da, und der Weg über die Brücke ist nicht weit.</p>
    <p id="start">Unterschied ist das keiner. Fort ist das nicht. Der Gerichtsmediziner ist nicht da.</p>
    <p id="mixed">Er hat das nicht so gemeint. This is what they said to him about the school. <span lang="en">Weekend</span></p>
    <p id="quote">Das ist für mich ein <i lang="en">weekend</i> und nicht mehr.</p></html>` }));
  const page = await context.newPage();
  await page.goto(`${PAGE}de`);
  const word = (id: string, text: string) => page.locator(`#${id} cyren-w`).filter({ hasText: new RegExp(`^${text}$`) });
  await expect(word('mixed', 'school')).toBeAttached();
  await expect(page.locator('#de cyren-w')).toHaveCount(0);

  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.getByRole('button', { name: '+ Add language' }).click();
  await popup.locator('#languages [data-id="de"]').first().click();
  await expect(word('de', 'Schule')).toHaveAttribute('data-cyren', 'Шуле');
  await expect(word('de', 'Strasse')).toHaveAttribute('data-cyren', 'Штрасе');
  await expect(word('de', 'für')).toHaveAttribute('data-cyren', 'фюа');
  await expect(word('de', 'über')).toHaveAttribute('data-cyren', 'юба');
  // The noun, not "weg" with its short vowel.
  await expect(word('de', 'Weg')).toHaveAttribute('data-ipa', 'v ˈeː k');
  await expect(word('mixed', 'nicht')).toBeAttached();
  await expect(word('mixed', 'school')).toBeAttached();
  // At the beginning, only the stress is open for the one, but the whole word for the other.
  await expect(word('start', 'Unterschied')).toHaveAttribute('data-ipa', 'ʊ n t ɐ ʃ iː t');
  await expect(word('start', 'Fort')).toHaveCount(0);
  await expect(word('start', 'Gerichtsmediziner')).toHaveAttribute('data-cyren', 'Герихцмедицина');
  // Declared to be English within a German sentence.
  await expect(word('quote', 'nicht')).toBeAttached();
  await expect(word('quote', 'weekend')).toHaveCount(0);

  await popup.locator('#languages li[data-id="en"] input[type="checkbox"]').first().uncheck();
  await expect(word('mixed', 'school')).toHaveCount(0);
  await expect(word('mixed', 'nicht')).toBeAttached();
  await popup.locator('#languages li[data-id="en"] input[type="checkbox"]').first().check();
  await popup.locator('#languages li[data-id="de"] input[type="checkbox"]').first().uncheck();
  await expect(word('mixed', 'school')).toBeAttached();
  await expect(word('mixed', 'nicht')).toHaveCount(0);
  await expect(page.locator('#de cyren-w')).toHaveCount(0);
});

test('a script that suits few words is added at the top, others at the end', async ({ context, extensionId }) => {
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  const rows = popup.locator('#scripts .choices li');
  const order = () => rows.evaluateAll((all) => all.map((row) => (row as HTMLElement).dataset.id));
  const add = async (id: string) => {
    await popup.locator('#scripts .add').click();
    await popup.locator(`#scripts .offers [data-id="${id}"]`).click();
    // The focus is taken to the new one, wherever it is.
    await expect(popup.locator(`#scripts li[data-id="${id}"] input`).first()).toBeFocused();
  };
  await add('kana');
  expect(await order()).toEqual(['kana', 'cyrillic']);
  await add('greek');
  expect(await order()).toEqual(['kana', 'cyrillic', 'greek']);
  // What the user arranges stays, also when another one is added.
  await popup.getByRole('button', { name: 'Rearrange' }).click();
  await popup.locator('#scripts li[data-id="kana"] .down').click();
  await add('georgian');
  expect(await order()).toEqual(['cyrillic', 'kana', 'greek', 'georgian']);
  await popup.reload();
  await expect.poll(order).toEqual(['cyrillic', 'kana', 'greek', 'georgian']);
});

test('languages can be rearranged, which leaves the page alone', async ({ context, extensionId }) => {
  const popup = await context.newPage();
  await popup.setViewportSize({ width: 352, height: 420 });
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  const ids = ['en', 'de', 'it', 'es', 'fr', 'pt', 'nl'] as const;
  await popup.evaluate((languages) => chrome.storage.sync.set({ languages }), ids.map((id) => ({ id, variant: LANGUAGES[id]![0], on: true })));
  await popup.reload();
  const page = await context.newPage();
  await page.goto(PAGE);
  await expect(page.locator('#en cyren-w').first()).toBeAttached();
  await page.evaluate(() => document.querySelector('#en cyren-w')!.setAttribute('data-same', ''));

  await popup.bringToFront();
  const button = popup.getByRole('button', { name: 'Rearrange' });
  const rows = popup.locator('#languages .choices li:visible');
  await expect(rows).toHaveCount(3);
  await button.scrollIntoViewIfNeeded();
  const top = async () => Math.round((await button.boundingBox())!.y);
  const before = await top();
  await button.click();
  // The list above gets longer, but the button stays under the pointer.
  await expect(rows).toHaveCount(ids.length);
  await popup.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  // It can only scroll by whole pixels.
  expect(Math.abs(await top() - before)).toBeLessThanOrEqual(1);

  await popup.locator('#languages li[data-id="nl"] .up').click();
  const order = () => popup.locator('#languages .choices li').evaluateAll((all) => all.map((item) => (item as HTMLElement).dataset.id));
  const wanted = ['en', 'de', 'it', 'es', 'fr', 'nl', 'pt'];
  expect(await order()).toEqual(wanted);
  await popup.reload();
  await expect.poll(order).toEqual(wanted);
  await page.bringToFront();
  await page.waitForTimeout(500);
  await expect(page.locator('[data-same]')).toBeAttached();
});

test('kana can be added, and its words do not break', async ({ context, extensionId }) => {
  await chooseMatches(context, { 'en-us/kana-hiragana': 80, 'en-us/kana-katakana': 80 });
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.getByRole('button', { name: '+ Add script' }).click();
  await popup.locator('#scripts [data-id="kana"]').first().click();
  await popup.locator('#scripts li[data-id="cyrillic"] input[type="checkbox"]').first().uncheck();
  const kana = popup.locator('#scripts li[data-id="kana"]');
  await kana.locator('.settings').click();
  await expect(kana.locator('.default')).toHaveAttribute('title', new RegExp(startOf('en-us', 'kana-hiragana')));
  // Each kana is another syllable, so no rare one could stand in.
  await expect(kana.locator('.rare-letters')).toHaveCount(0);
  await popup.getByRole('button', { name: 'Colours' }).click();
  // Letters only: ー lengthens the one before it and says nothing by itself.
  await expect(kana.locator('.example')).toHaveText('あいう');

  const page = await context.newPage();
  await page.goto(PAGE);
  const words = page.locator('#en cyren-w');
  await expect(words.filter({ hasText: 'large' })).toHaveAttribute('data-cyren', 'らーじ');
  const broken = () => words.evaluateAll((all) => all.filter((w) => w.getClientRects().length > 1).length);
  for (let width = 90; width <= 200; width += 10) {
    await page.locator('#en').evaluate((p, w) => { (p as HTMLElement).style.width = `${w}px`; }, width);
    expect(await broken()).toBe(0);
  }
  await kana.locator('select').selectOption({ label: 'Katakana' });
  await expect(words.filter({ hasText: 'large' })).toHaveAttribute('data-cyren', 'ラージ');
});

test('Korean can be added, and its words do not break', async ({ context, extensionId }) => {
  await chooseMatches(context, { 'en-us/hangul-korean': 80 });
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.getByRole('button', { name: '+ Add script' }).click();
  await popup.locator('#scripts [data-id="hangul"]').first().click();
  await popup.locator('#scripts li[data-id="cyrillic"] input[type="checkbox"]').first().uncheck();
  const hangul = popup.locator('#scripts li[data-id="hangul"]');
  await hangul.locator('.settings').click();
  await expect(hangul.locator('.default')).toHaveAttribute('title', new RegExp(startOf('en-us', 'hangul-korean')));
  await expect(hangul.locator('.rare-letters')).toHaveCount(0);
  await popup.getByRole('button', { name: 'Colours' }).click();
  await expect(hangul.locator('.example')).toHaveText('가나다');

  const page = await context.newPage();
  await page.goto(PAGE);
  const words = page.locator('#en cyren-w');
  await expect(words.filter({ hasText: 'speak' })).toHaveAttribute('data-cyren', '스피크');
  const broken = () => words.evaluateAll((all) => all.filter((w) => w.getClientRects().length > 1).length);
  for (let width = 90; width <= 200; width += 10) {
    await page.locator('#en').evaluate((p, w) => { (p as HTMLElement).style.width = `${w}px`; }, width);
    expect(await broken()).toBe(0);
  }
});

test('Greek can be added and takes the words that Cyrillic leaves', async ({ context, extensionId }) => {
  await chooseMatches(context, { 'en-us/cyrillic-russian': 85, 'en-us/greek-modern': 83 });
  const page = await context.newPage();
  await page.goto(PAGE);
  const words = page.locator('#en cyren-w');
  await expect(words.filter({ hasText: 'large' })).toHaveAttribute('data-script', 'cyrillic');
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.getByRole('button', { name: '+ Add script' }).click();
  const offer = popup.locator('#scripts [data-id="greek"]').first();
  await expect(offer).toHaveAttribute('title', /similar to: Cyrillic/);
  await offer.click();
  await expect(words.filter({ hasText: 'large' })).toHaveAttribute('data-cyren', 'лардж');
  // Told apart from the start, as many letters look the same.
  await expect(words.filter({ hasText: /^The$/ }).first()).toHaveAttribute('data-cyren', 'Δε');
  const color = (script: string) => page.locator(`#en [data-script="${script}"]`).first().evaluate((w) => getComputedStyle(w, '::before').color);
  expect(await color('greek')).not.toBe(await color('cyrillic'));
  await popup.locator('#scripts li[data-id="cyrillic"] input[type="checkbox"]').first().uncheck();
  await expect(words.and(page.locator('[data-script="greek"]')).first()).toBeAttached();
  await expect(words.and(page.locator('[data-script="cyrillic"]'))).toHaveCount(0);

  // No letter could be swapped for English in Greek, so there is no slider for it.
  const greek = popup.locator('#scripts li[data-id="greek"]');
  await greek.locator('.settings').click();
  await expect(greek.locator('.slider')).toHaveCount(1);
  await expect(greek.locator('.rare-letters')).toHaveCount(0);
  // For French there are some.
  await popup.getByRole('button', { name: '+ Add language' }).click();
  await popup.locator('#languages .offers [data-id="fr"]').click();
  await expect(greek.locator('.rare-letters')).toBeVisible();
  await greek.locator('.rare').fill('0.1');
  await expect(greek.locator('.examples')).toHaveText('None of the example words changes at this setting.');
  await greek.locator('.rare').fill('1');
  await expect(greek.locator('.examples')).toContainText('fille');
  await popup.locator('#languages li[data-id="fr"] input[type="checkbox"]').uncheck();
  await expect(greek.locator('.rare-letters')).toHaveCount(0);
});

test('languages and scripts can be switched off, removed and added again', async ({ context, extensionId }) => {
  const page = await context.newPage();
  await page.goto(PAGE);
  const words = page.locator('cyren-w');
  await expect(words.first()).toBeAttached();
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  for (const [list, id] of [['#languages', 'en'], ['#scripts', 'cyrillic']] as const) {
    const root = popup.locator(list);
    const offer = root.locator(`.offers [data-id="${id}"]`);
    // A single entry has no order.
    await expect(root.locator('.add')).toBeVisible();
    await expect(root.getByRole('button', { name: 'Rearrange' })).toHaveCount(0);
    await root.locator('[type="checkbox"]').uncheck();
    await expect(words).toHaveCount(0);
    await expect(root.locator(':scope > .hint').first()).toBeVisible();
    await expect.poll(() => context.serviceWorkers()[0]!.evaluate(() => chrome.action.getTitle({}))).toContain('(inactive)');
    await root.locator('[type="checkbox"]').check();
    await expect(words.first()).toBeAttached();
    await root.locator('.choices > li').hover();
    await root.locator('.remove').click();
    await expect(root.locator('.choices > li')).toHaveCount(0);
    await expect(words).toHaveCount(0);
    await popup.reload();
    await expect(root.locator('.add')).toBeVisible();
    await expect(root.locator('.choices > li')).toHaveCount(0);
    await root.locator('.add').click();
    await offer.click();
    await expect(root.locator('.add')).toBeVisible();
    await expect(words.first()).toBeAttached();
  }
  // With everything on offer in the list, there is nothing to add.
  const languages = popup.locator('#languages');
  await languages.locator('.add').click();
  const others = await languages.locator('.offers [data-id]:enabled').count();
  for (let added = 1; added <= others; added++) {
    if (added > 1) await languages.locator('.add').click();
    await languages.locator('.offers [data-id]:enabled').first().click();
    await expect(languages.locator('.choices > li')).toHaveCount(added + 1);
  }
  await expect(languages.locator('.add')).toBeHidden();
});

test('the texts of every language fit into the popup', async ({ context, extensionId }) => {
  test.setTimeout(120_000);
  const popup = await context.newPage();
  // As wide as the popup.
  await popup.setViewportSize({ width: 352, height: 600 });
  // The language of the browser cannot be changed while it runs, and not in the same way on every system.
  await popup.addInitScript(() => {
    const texts = JSON.parse(localStorage.getItem('texts') ?? '{}') as Record<string, { message: string }>;
    chrome.i18n.getMessage = (key, values = []) => (texts[key]?.message ?? '').replace(/\$(\d)/g, (_, n) => [values].flat()[n - 1] ?? '');
  });
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.evaluate(async () => {
    await chrome.storage.local.set({ hints: true });
    await chrome.storage.sync.set({
      languages: [{ id: 'en', variant: 'en-us', on: true }, { id: 'es', variant: 'es-419', on: true }],
      scripts: [{ id: 'cyrillic', variant: 'cyrillic-macedonian', on: true }, { id: 'armenian', variant: 'armenian-eastern', on: true }],
    });
  });
  for (const locale of readdirSync('public/_locales')) {
    const texts = readFileSync(`public/_locales/${locale}/messages.json`, 'utf8');
    await popup.evaluate((all) => localStorage.setItem('texts', all), texts);
    await popup.reload();
    await expect(popup.locator('#languages .add')).toHaveText(JSON.parse(texts).addLanguage.message);
    await popup.locator('#scripts .settings').first().click();
    await popup.locator('#scripts .add').click();
    const cut = await popup.evaluate(() => [document.documentElement, ...document.querySelectorAll<HTMLElement>('button, .hint, .row, .tools, .offers, h1, h2, label')]
      .filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' && e.clientWidth > 0)
      .map((e) => `${e.tagName}.${e.className}: ${e.textContent!.slice(0, 60)}`));
    expect.soft(cut, locale).toEqual([]);
    if (process.env.SHOTS) await popup.screenshot({ path: `${process.env.SHOTS}/${locale}.png`, fullPage: true });
  }
});

test('colours can be chosen in the popup and show on the page', async ({ context, extensionId }) => {
  const page = await context.newPage();
  await page.goto(PAGE);
  const word = page.locator('#en cyren-w').first();
  await expect(word).toBeAttached();
  const plain = await word.evaluate((w) => getComputedStyle(w, '::before').color);
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  // With a single script its colour is one of its settings.
  await expect(popup.getByRole('button', { name: 'Colours' })).toHaveCount(0);
  await expect(popup.locator('.hue')).toBeHidden();
  await popup.locator('#scripts .settings').click();
  await popup.locator('.hue').fill('200');
  await expect.poll(() => word.evaluate((w) => getComputedStyle(w, '::before').color)).not.toBe(plain);
  expect(await popup.evaluate(async () => (await chrome.storage.sync.get()).scripts[0].tint)).toEqual({ hue: 200, strength: 35 });
  await popup.locator('.strength').fill('0');
  await expect.poll(() => word.evaluate((w) => getComputedStyle(w, '::before').color)).toBe(plain);
});

test('every slider can be set back by its mark, also with several languages', async ({ context, extensionId }) => {
  await chooseMatches(context, { 'en-us/cyrillic-russian': 77, 'de-de/cyrillic-russian': 78 });
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.evaluate(() => chrome.storage.sync.set({
    languages: [{ id: 'en', variant: 'en-us', on: true }, { id: 'de', variant: 'de-de', on: true }],
    scripts: [{ id: 'cyrillic', variant: 'cyrillic-russian', on: true }],
  }));
  await popup.reload();
  await popup.locator('#scripts .settings').click();
  for (const [i, dialect] of (['en-us', 'de-de'] as const).entries()) {
    const slider = popup.locator('#scripts .slider:not(.rare-letters)').nth(i);
    await expect(slider.locator('input[type="range"]')).toHaveValue(String(77 + i));
    await slider.locator('.default').click();
    await expect(slider.locator('input[type="range"]')).toHaveValue(String(defaultMatchOf(dialect, 'cyrillic-russian')));
  }
});

test('examples of rare letters come from the next language where the first has none', async ({ context, extensionId }) => {
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.evaluate(() => chrome.storage.sync.set({
    languages: [{ id: 'fr', variant: 'fr-fr', on: true }, { id: 'en', variant: 'en-us', on: true }],
    scripts: [{ id: 'cyrillic', variant: 'cyrillic-russian', on: true }],
  }));
  await popup.reload();
  await popup.locator('#scripts .settings').click();
  await expect(popup.locator('.examples')).toContainText('lights: лайц instead of лайтс');
});

test('rare letters can be favoured more or less', async ({ context, extensionId }) => {
  await chooseMatches(context, { 'en-us/cyrillic-russian': 85 });
  await context.route('https://example.org/', (route) => route.fulfill({
    contentType: 'text/html; charset=utf-8', body: '<p lang="en">They are making a local plan for all of the people in ten minutes.</p>',
  }));
  const page = await context.newPage();
  await page.goto('https://example.org/');
  const word = (text: string) => page.locator('cyren-w', { hasText: text });
  await expect(word('minutes')).toHaveAttribute('data-cyren', 'минуц');
  await expect(word('local')).toHaveAttribute('data-cyren', 'лоукал');

  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.locator('#scripts .settings').click();
  const slider = popup.locator('#scripts .rare');
  await expect(slider).toHaveValue('0.5');
  await expect(popup.locator('#scripts .settings')).toHaveAttribute('aria-label', /≥ 85 %, rare letters/);
  const examples = popup.locator('.examples > div');
  await expect(examples.first()).toHaveText('lights: лайц instead of лайтс');
  await popup.locator('#scripts .slider:not(.rare-letters) input').fill('95');
  await expect(examples.filter({ hasText: 'shirt' })).toHaveCount(0);
  await popup.locator('#scripts .slider:not(.rare-letters) input').fill('85');
  await expect(examples.filter({ hasText: 'shirt' })).toHaveCount(1);
  const height = async () => (await popup.locator('.rare-letters').boundingBox())!.height;
  const before = await height();
  await slider.fill('1');
  await expect(examples).toHaveCount(3);
  await expect(examples.first()).toHaveText('nature: нейчёр instead of нейчур');
  expect(Math.abs(await height() - before)).toBeLessThan(1);
  await expect(word('local')).toHaveAttribute('data-cyren', 'лоукял');
  await slider.fill('0');
  await expect(examples).toHaveText(['Every word gets the spelling that sounds closest.']);
  expect(Math.abs(await height() - before)).toBeLessThan(1);
  await expect(word('local')).toHaveAttribute('data-cyren', 'лоукал');
  await expect(word('minutes')).toHaveAttribute('data-cyren', 'минутс');
  await popup.reload();
  await expect(slider).toHaveValue('0');
});

test('the popup shows values on hover and the whole list of elements', async ({ context, extensionId }) => {
  const popup = await context.newPage();
  await popup.setViewportSize({ width: 390, height: 480 });
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  const settings = popup.locator('#scripts .settings');
  await expect(settings).toHaveText('');
  await settings.click();
  await expect(popup.getByTitle('Minimum: ≥ 70 %')).toHaveText('more words');
  await expect(popup.getByTitle('Maximum: ≥ 95 %')).toHaveText('closer sounds');

  const slider = popup.locator('#scripts .slider:not(.rare-letters) input');
  const value = popup.locator('#scripts .value');
  await expect(value).toBeHidden();
  await slider.hover();
  await expect(value).toHaveText(startOf('en-us', 'cyrillic-russian'));
  await expect(value).toBeVisible();
  // It follows the thumb while it is dragged, and stays inside the popup at both ends.
  const box = (await slider.boundingBox())!;
  await popup.mouse.down();
  for (const [x, text] of [[box.x + 1, '≥ 70 %'], [box.x + box.width - 1, '≥ 95 %']] as const) {
    await popup.mouse.move(x, box.y + box.height / 2);
    await expect(value).toHaveText(text);
    const bubble = (await value.boundingBox())!;
    expect(bubble.x).toBeGreaterThanOrEqual(0);
    expect(Math.abs(bubble.x + bubble.width / 2 - x)).toBeLessThan(12);
    expect(bubble.y + bubble.height).toBeLessThanOrEqual(box.y + 1);
  }
  await popup.mouse.up();

  await popup.locator('#parts-button').click();
  await expect(popup.locator('#parts-panel .hint')).toBeInViewport({ ratio: 1 });
  expect(await popup.evaluate(() => scrollY + innerHeight - document.documentElement.scrollHeight)).toBeGreaterThan(-1);
});

test('what a button opens is scrolled into view, but never the button out of it', async ({ context, extensionId }) => {
  const popup = await context.newPage();
  await popup.setViewportSize({ width: 390, height: 480 });
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  const button = popup.locator('#scripts .settings');
  const end = popup.locator('#scripts li .tint');
  await button.click();
  await expect(end).toBeInViewport({ ratio: 1 });
  await expect(button).toBeInViewport({ ratio: 1 });
  await button.click();

  // Too small for both: the button stays, right below the title row.
  await popup.setViewportSize({ width: 390, height: 300 });
  await popup.evaluate(() => scrollTo(0, 0));
  await button.click();
  await expect(end).not.toBeInViewport({ ratio: 1 });
  const [title, opener] = [(await popup.locator('header').boundingBox())!, (await button.boundingBox())!];
  expect(opener.y - title.y - title.height).toBeGreaterThanOrEqual(0);
  expect(opener.y - title.y - title.height).toBeLessThan(10);

  // A change that draws the list again leaves the view where it is.
  await popup.evaluate(() => scrollTo(0, 0));
  await popup.locator('#languages .choice select').selectOption('en-gb');
  await popup.waitForTimeout(300);
  expect(await popup.evaluate(() => scrollY)).toBe(0);
});

test('a popup that grows after something was opened is not scrolled further than needed', async ({ context, extensionId }) => {
  const popup = await context.newPage();
  await popup.setViewportSize({ width: 390, height: 402 });
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  const end = popup.locator('#scripts li .tint');
  await popup.locator('#scripts .settings').click();
  await popup.setViewportSize({ width: 390, height: 600 });
  await expect(end).toBeInViewport({ ratio: 1 });
  await expect.poll(() => popup.evaluate(() => scrollY)).toBe(0);

  // Later changes of the size have nothing to do with it.
  await popup.waitForTimeout(600);
  await popup.setViewportSize({ width: 390, height: 402 });
  await popup.evaluate(() => scrollTo(0, 50));
  await popup.setViewportSize({ width: 390, height: 420 });
  await popup.waitForTimeout(100);
  expect(await popup.evaluate(() => scrollY)).toBe(50);
});

test('text has the same size as in other browsers', async ({ context, extensionId }) => {
  const page = await context.newPage();
  for (const [name, text, hint] of [['popup', '#languages .name', 'h2'], ['options', 'main', '.hint']] as const) {
    await page.goto(`chrome-extension://${extensionId}/${name}.html`);
    const size = (selector: string) => page.locator(selector).first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
    expect(await size(text)).toBeCloseTo(13, 0);
    expect(await size(hint)).toBeCloseTo(12, 0);
  }
});

test('everything to click on is large enough at the text size of the browser', async ({ context, extensionId }) => {
  const page = await context.newPage();
  await page.goto(PAGE);
  await expect(page.locator('cyren-w').first()).toBeAttached();
  const popup = await popupFor(page, extensionId);
  await expect(popup.locator('#filter')).toBeVisible();
  await popup.locator('#scripts .settings').click();
  await popup.locator('#parts-button').click();
  await expect(popup.locator('.hue')).toBeVisible();
  expect(await tooClose(popup)).toEqual([]);

  const options = await context.newPage();
  await options.goto(`chrome-extension://${extensionId}/options.html`);
  await options.evaluate(() => chrome.storage.local.set({ excluded: ['a.com', 'b.com', 'c.com/d'] }));
  await expect(options.locator('.remove')).toHaveCount(3);
  await options.locator('#add').click();
  await options.locator('#address').fill('example.com/a');
  await expect(options.locator('#reach')).toBeVisible();
  expect(await tooClose(options)).toEqual([]);
});

test('the popup links to a way to support the project', async ({ context, extensionId }) => {
  await context.route('https://ko-fi.com/**', (route) => route.fulfill({ contentType: 'text/html', body: 'Ko-fi' }));
  const popup = await context.newPage();
  await popup.setViewportSize({ width: 380, height: 600 });
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.bringToFront();
  await expect(popup.locator('#support-tip')).toBeHidden();
  await popup.locator('#support').hover();
  await expect(popup.locator('#support-tip')).toBeVisible();
  await expect(popup.locator('#support-tip')).toBeInViewport({ ratio: 1 });
  const opened = context.waitForEvent('page');
  await popup.locator('#support').click();
  await expect(await opened).toHaveURL('https://ko-fi.com/trummler');
});

test('controls in the popup react only to the pointer on themselves', async ({ context, extensionId }) => {
  const page = await context.newPage();
  await page.goto(PAGE);
  await expect(page.locator('cyren-w').first()).toBeAttached();
  const popup = await popupFor(page, extensionId);
  await expect(popup.locator('#filter')).toBeVisible();
  // Browsers hardly draw tabs in the background, which hovering waits for.
  await popup.bringToFront();
  await popup.locator('#parts-button').click();
  await popup.locator('#scripts .settings').click();
  const names = popup.locator('.row:has(input, select) > span, .choice > span, .panel > span');
  await expect(names).toHaveCount(15);
  for (const name of await names.all()) {
    await name.hover();
    await expect(popup.locator('input:hover, select:hover, .match:hover, .settings:hover')).toHaveCount(0);
  }
  await popup.locator('#languages .choice select').hover();
  await expect(popup.locator('select:hover')).toHaveCount(1);
});

test('the introduction respells its example in the script that is picked', async ({ context, extensionId }) => {
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/welcome.html`);
  const words = page.locator('#sample cyren-w');
  await expect(words.first()).toHaveAttribute('data-script', 'cyrillic');
  await expect(page.locator('cyren-w')).toHaveCount(await words.count());
  // Looking at the page alone chooses nothing.
  expect(await page.evaluate(() => chrome.storage.sync.get())).toEqual({});
  await expect(page.locator('#try')).toHaveAttribute('href', 'https://en.wikipedia.org/wiki/Tree');

  await page.locator('input[value="greek"]').check();
  await expect(words.first()).toHaveAttribute('data-script', 'greek');
  await expect.poll(() => page.evaluate(() => chrome.storage.sync.get())).toEqual({ scripts: [{ id: 'greek', on: true, variant: 'greek-modern' }] });
  await page.bringToFront();
  await words.first().hover({ force: true });
  await expect(page.locator('cyren-tip')).toBeVisible();
  expect(await tooClose(page)).toEqual([]);

  // A script keeps what was set for it while others are tried.
  const stored = () => page.evaluate(async () => (await chrome.storage.sync.get() as { scripts: unknown }).scripts);
  await expect(page.locator('#variant')).toBeHidden();
  await page.locator('input[value="cyrillic"]').check();
  await page.locator('#variant').selectOption('cyrillic-serbian');
  await expect.poll(stored).toEqual([{ id: 'cyrillic', on: true, variant: 'cyrillic-serbian' }]);
  await expect(page.locator('#colors')).toBeHidden();
  await page.locator('#colors-button').click();
  await page.locator('#colors .strength').fill('40');
  await expect(words.first()).toHaveAttribute('data-tinted', '');
  const coloured = [{ id: 'cyrillic', on: true, variant: 'cyrillic-serbian', tint: { hue: 30, strength: 40 } }];
  await expect.poll(stored).toEqual(coloured);
  expect(await tooClose(page)).toEqual([]);
  await expect(page.locator('input[value="georgian"]')).toBeHidden();
  await page.locator('#more-scripts').click();
  await page.locator('input[value="georgian"]').check();
  await expect(words.first()).toHaveAttribute('data-script', 'georgian');
  await expect(words.first()).not.toHaveAttribute('data-tinted');
  await page.locator('input[value="cyrillic"]').check();
  await expect.poll(stored).toEqual(coloured);
  await expect(page.locator('#variant')).toHaveValue('cyrillic-serbian');

  // A change in the popup shows up here, and is not undone by the next one.
  await page.evaluate(() => chrome.storage.sync.set({ scripts: [{ id: 'cyrillic', on: true, variant: 'cyrillic-bulgarian', rare: 1 }] }));
  await expect(page.locator('#variant')).toHaveValue('cyrillic-bulgarian');
  await page.locator('#variant').selectOption('cyrillic-russian');
  await expect.poll(stored).toEqual([{ id: 'cyrillic', on: true, variant: 'cyrillic-russian', rare: 1 }]);

  // The first change of a colour leaves the slider in place, so that the arrow keys go on working.
  await page.evaluate(() => chrome.storage.sync.set({ scripts: [{ id: 'greek', on: true, variant: 'greek-modern' }] }));
  await expect(page.locator('input[value="greek"]')).toBeChecked();
  await page.locator('#colors .strength').focus();
  for (const strength of [1, 2, 3]) {
    await page.keyboard.press('ArrowRight');
    await expect.poll(stored).toEqual([{ id: 'greek', on: true, variant: 'greek-modern', tint: { hue: 30, strength } }]);
    await expect(page.locator('#colors .strength')).toBeFocused();
  }

  // A script that was switched off in the popup is in use once it is picked here.
  await page.evaluate(() => chrome.storage.sync.set({ scripts: [{ id: 'greek', on: false, variant: 'greek-modern' }] }));
  await expect(page.locator('input[value="greek"]')).not.toBeChecked();
  await page.locator('input[value="greek"]').check();
  await expect.poll(stored).toEqual([{ id: 'greek', on: true, variant: 'greek-modern' }]);

  // The example follows the minimum match that is set in the popup.
  await expect.poll(() => words.count()).toBeGreaterThan(12);
  await page.evaluate(() => chrome.storage.sync.set({ matches: { 'en-us/greek-modern': 95, 'en-gb/greek-modern': 95 } }));
  await expect.poll(async () => { const count = await words.count(); return count > 0 && count < 12; }).toBe(true);

  // A picked script that is not among the first ones is not hidden.
  await page.evaluate(() => chrome.storage.sync.set({ scripts: [{ id: 'lao', on: true, variant: 'lao-standard' }] }));
  await page.reload();
  await expect(page.locator('input[value="lao"]')).toBeVisible();
  await expect(page.locator('input[value="lao"]')).toBeChecked();

  // Several scripts, as synced from another device, are not to be lost by a click.
  await page.evaluate(() => chrome.storage.sync.set({ scripts: [{ id: 'greek', on: true, variant: 'greek-modern' }, { id: 'thai', on: true, variant: 'thai-standard' }] }));
  await expect(page.locator('#pick')).toBeHidden();
  await page.reload();
  await expect(words.first()).toBeAttached();
  await expect(page.locator('#pick')).toBeHidden();
});

test('settings can be saved to a file, reset and loaded again', async ({ context, extensionId }) => {
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  const chosen = { showIpa: false, scripts: [{ id: 'greek', variant: 'greek-modern', on: true }], matches: { 'en-us/greek-modern': 77 } };
  const excluded = ['example.com', 'example.org/a'];
  await popup.evaluate(([synced, local]) => Promise.all([chrome.storage.sync.set(synced!), chrome.storage.local.set(local!)]), [chosen, { excluded }] as object[]);
  const stored = () => popup.evaluate(async () => ({ ...await chrome.storage.sync.get(), ...await chrome.storage.local.get() }));

  const opened = context.waitForEvent('page');
  // The popup closes itself, but is still needed here.
  await popup.evaluate(() => { window.close = () => {}; });
  await popup.locator('#manage-filters').click();
  const options = await opened;
  await expect(options.locator('#backup')).toBeInViewport();
  await expect(options.locator('#report a')).toHaveAttribute('href', /\/issues$/);
  await expect(options.locator('#entries li')).toHaveCount(2);
  expect(await tooClose(options)).toEqual([]);

  const download = options.waitForEvent('download');
  await options.locator('#save-file').click();
  const saved = await download;
  expect(saved.suggestedFilename()).toMatch(/^cyrillic-english-\d{4}-\d\d-\d\d\.json$/);
  const file = { name: 'settings.json', mimeType: 'application/json', buffer: readFileSync(await saved.path()) };

  await options.locator('#reset').click();
  await expect(options.locator('#entries li')).toHaveCount(0);
  await expect.poll(stored).toEqual({ excluded: [] });
  // Once more changes nothing, so that the settings before the first time are still the ones to go back to.
  await options.locator('#reset').dblclick();
  await options.locator('#undo').click();
  await expect(options.locator('#entries li')).toHaveCount(2);
  await expect.poll(stored).toEqual({ ...chosen, excluded });
  await expect(options.locator('#undo')).toBeHidden();

  // Choices that the file does not know do not outlive it.
  await popup.evaluate(() => chrome.storage.sync.set({ enabled: false, showIpa: true }));
  await options.locator('#file').setInputFiles({ ...file, buffer: Buffer.from('no settings') });
  await expect(options.locator('#backup-status')).toHaveClass('failed');
  await options.locator('#file').setInputFiles(file);
  await expect(options.locator('#backup-status')).not.toHaveClass('failed');
  await expect.poll(stored).toEqual({ ...chosen, excluded });
});

test('the next address can be entered while the last one is still being stored', async ({ context, extensionId }) => {
  const options = await context.newPage();
  await options.goto(`chrome-extension://${extensionId}/options.html`);
  // The list shows a new entry as soon as it is stored, but storing takes one more step.
  await options.evaluate(() => {
    const local = chrome.storage.local as unknown as { remove: (keys: string) => Promise<void> };
    const remove = local.remove.bind(local);
    local.remove = async (keys) => {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      return remove(keys);
    };
  });
  await options.locator('#add').click();
  await options.locator('#address').fill('example.com');
  await options.locator('#address').press('Enter');
  await expect(options.locator('#entries span')).toHaveText(['example.com']);
  await options.locator('#add').click();
  await options.locator('#address').fill('example.org');
  await expect(options.locator('#status')).toContainText('example.com');
  await expect(options.locator('#address')).toHaveValue('example.org');
  await expect(options.locator('#address')).toBeFocused();
});

test('the popup explains itself on demand, and by default where nothing can hover', async ({ context, extensionId }) => {
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  const button = popup.locator('#hints');
  const help = popup.locator('#languages .help');
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await expect(help).toBeHidden();
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(help).toBeVisible();
  for (const text of await popup.locator('.help').allTextContents()) expect(text).not.toBe('');
  // Each points at the control right above it, so it has to stay on one line.
  const lines = await popup.locator('.below-control').evaluateAll((all) => all.map((e) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight))));
  expect(lines).toEqual([1, 1]);
  await popup.locator('#scripts .settings').click();
  await expect(popup.locator('#scripts .below-control')).toBeHidden();
  // The warning of a similar script is otherwise only a tooltip.
  await popup.locator('#scripts .add').click();
  // Greek and Latin have one.
  await expect(popup.locator('#scripts .offers .help')).toContainText(['Cyrillic', 'Cyrillic']);
  expect(await popup.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await popup.reload();
  await expect(help).toBeVisible();

  await popup.evaluate(() => chrome.storage.local.remove('hints'));
  await popup.addInitScript(() => {
    const { matchMedia } = window;
    window.matchMedia = (query) => matchMedia.call(window, query.replace('hover: hover', 'hover: none'));
  });
  await popup.reload();
  await expect(help).toBeVisible();
  await button.click();
  await popup.reload();
  await expect(help).toBeHidden();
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
  await add('example.com/ä/?b');
  await expect(options.locator('#error')).not.toBeEmpty();
  await address.press('Escape');
  await add('EXAMPLE.com');
  await expect(options.locator('#error')).toContainText('example.com');
  await address.press('Escape');
  await expect(options.locator('#form')).toBeHidden();

  await options.locator('#entries button').last().dblclick();
  await expect(names).toHaveText(['example.com', 'example.com/ä?b']);
  await expect(options.locator('#entries button').last()).toBeFocused();
  await expect(page.locator('cyren-w').first()).toBeAttached();
  // Two changes without a pause do not overwrite each other.
  await options.evaluate(() => document.querySelectorAll<HTMLElement>('#entries button').forEach((button) => button.click()));
  await expect(options.locator('#empty')).toBeVisible();
  expect(await stored(options)).toEqual({ excluded: [] });
  // A change made elsewhere shows up too.
  await options.evaluate(() => chrome.storage.local.set({ excluded: ['a.com'] }));
  await expect(names).toHaveText(['a.com']);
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

test('the menu copies the selected text as it is shown', async ({ context }) => {
  test.skip(!process.env.CI, 'would overwrite the clipboard of the machine it runs on');
  await context.grantPermissions(['clipboard-read'], { origin: PAGE });
  // Without https, a page has no clipboard API.
  const plain = 'http://plain.example/';
  await context.route(`${plain}**`, (route) => route.fulfill({ contentType: 'text/html', body: FIXTURE }));
  const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker');
  const reader = await context.newPage();
  await reader.goto(PAGE);
  // Another text each time, so that the first copy cannot pass for the second.
  for (const [address, part] of [[PAGE, '#en'], [plain, '#inline']] as const) {
    const page = await context.newPage();
    await page.goto(address);
    const words = page.locator(`${part} cyren-w`);
    await expect(words.first()).toBeAttached();
    await page.evaluate((part) => getSelection()!.selectAllChildren(document.querySelector(part)!), part);
    // Playwright cannot reach the menu, which opens by this click.
    await page.locator(part).click({ button: 'right', position: { x: 5, y: 10 } });
    await worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      chrome.contextMenus.onClicked.dispatch({ menuItemId: 'copy-respelled', selectionText: 'from the browser', frameId: 0 }, tab);
    });
    const shown = (await words.evaluateAll((all) => all.map((w) => (w as HTMLElement).dataset.cyren))).join(' ');
    await reader.bringToFront();
    await expect.poll(async () => (await reader.evaluate(() => navigator.clipboard.readText())).match(/\p{Script=Cyrillic}+/gu)?.join(' '), address).toBe(shown);
    await page.close();
  }
});

test.describe('frames', () => {
  const OTHER = 'http://127.0.0.1/';
  const SENTENCE = 'The large model can speak good English, and we like a big test.';
  const inner = `<!doctype html><html lang="en"><body><p id="in">${SENTENCE}</p></body></html>`;

  const open = async (context: BrowserContext, html: string): Promise<Page> => {
    await context.route(`${OTHER}**`, (route) => route.fulfill({ contentType: 'text/html', body: inner }));
    await context.route(`${PAGE}inner`, (route) => route.fulfill({ contentType: 'text/html', body: inner }));
    await context.route(`${PAGE}outer**`, (route) => route.fulfill({ contentType: 'text/html', body: `<!doctype html><html lang="en"><body><p id="en">${SENTENCE}</p>${html}</body></html>` }));
    const page = await context.newPage();
    await page.goto(`${PAGE}outer`);
    await expect(page.locator('#en cyren-w').first()).toBeAttached();
    return page;
  };

  test('are respelled, wherever their content comes from', async ({ context }) => {
    const page = await open(context, `<iframe id="same" src="/inner"></iframe><iframe id="other" src="${OTHER}"></iframe><iframe id="written" srcdoc="<p>${SENTENCE}</p>"></iframe>`);
    for (const id of ['same', 'other', 'written']) {
      await expect(page.frameLocator(`#${id}`).locator('cyren-w').filter({ hasText: 'large' })).toHaveAttribute('data-cyren', 'лардж');
    }
  });

  test('are left alone until they are seen, and while they are too small to read', async ({ context }) => {
    const page = await open(context, `<iframe id="tiny" src="/inner" width="1" height="1"></iframe><div style="height: 5000px"></div><iframe id="far" src="/inner"></iframe>`);
    await page.waitForTimeout(1500);
    await expect(page.frameLocator('#tiny').locator('cyren-w')).toHaveCount(0);
    await expect(page.frameLocator('#far').locator('cyren-w')).toHaveCount(0);
    await page.locator('#far').scrollIntoViewIfNeeded();
    await expect(page.frameLocator('#far').locator('cyren-w').first()).toBeAttached();
    await page.evaluate(() => scrollTo(0, 0));
    await page.locator('#tiny').evaluate((f) => { f.setAttribute('width', '300'); f.setAttribute('height', '100'); });
    await expect(page.frameLocator('#tiny').locator('cyren-w').first()).toBeAttached();
  });

  test('follow the page when it is left out, also after a change of address', async ({ context, extensionId }) => {
    const page = await open(context, `<iframe id="other" src="${OTHER}"></iframe>`);
    const words = page.frameLocator('#other').locator('cyren-w');
    await expect(words.first()).toBeAttached();
    const popup = await context.newPage();
    await popup.goto(`chrome-extension://${extensionId}/popup.html`);
    const leaveOut = (excluded: string[]) => popup.evaluate((list) => chrome.storage.local.set({ excluded: list }), excluded);

    await leaveOut(['localhost/left-out']);
    await page.waitForTimeout(400);
    await expect(words.first()).toBeAttached();
    await page.evaluate(() => history.pushState(null, '', '/left-out'));
    await expect(words).toHaveCount(0);
    await page.evaluate(() => history.pushState(null, '', '/outer'));
    await expect(words.first()).toBeAttached();

    await leaveOut(['127.0.0.1']);
    await expect(words).toHaveCount(0);
    await expect(page.locator('#en cyren-w').first()).toBeAttached();
  });

  test('are left out along with the element they are in', async ({ context }) => {
    const page = await open(context, `<div translate="no"><iframe id="around" src="/inner"></iframe></div>
      <iframe id="itself" translate="no" src="/inner"></iframe>
      <iframe id="nested" class="notranslate" srcdoc="<iframe src='/inner'></iframe>"></iframe>`);
    await page.waitForTimeout(1500);
    await expect(page.frameLocator('#around').locator('cyren-w')).toHaveCount(0);
    await expect(page.frameLocator('#itself').locator('cyren-w')).toHaveCount(0);
    await expect(page.frameLocator('#nested').frameLocator('iframe').locator('cyren-w')).toHaveCount(0);
  });

  test('belong to the site that wrote them', async ({ context, extensionId }) => {
    const popup = await context.newPage();
    await popup.goto(`chrome-extension://${extensionId}/popup.html`);
    await popup.evaluate(() => chrome.storage.local.set({ excluded: ['127.0.0.1'] }));
    const page = await open(context, '<iframe id="writer" src="/inner"></iframe>');
    await context.route(`${OTHER}writer`, (route) => route.fulfill({ contentType: 'text/html', body: `<html lang="en"><iframe srcdoc="<p>${SENTENCE}</p>"></iframe></html>` }));
    const words = page.frameLocator('#writer').frameLocator('iframe').locator('cyren-w');
    await page.locator('#writer').evaluate((f, src) => { (f as HTMLIFrameElement).src = src; }, `${OTHER}writer`);
    await expect(page.frameLocator('#writer').frameLocator('iframe').locator('p')).toBeAttached();
    await page.waitForTimeout(1500);
    await expect(words).toHaveCount(0);
    await popup.evaluate(() => chrome.storage.local.set({ excluded: [] }));
    await expect(words.first()).toBeAttached();
  });

  test('are followed when their page is written anew', async ({ context }) => {
    const page = await open(context, '<iframe id="near" src="/inner"></iframe><div style="height: 5000px"></div><iframe id="far" src="/inner"></iframe>');
    await expect(page.frameLocator('#near').locator('cyren-w').first()).toBeAttached();
    await page.waitForTimeout(500);
    for (const id of ['near', 'far']) {
      await page.locator(`#${id}`).evaluate((f) => {
        const doc = (f as HTMLIFrameElement).contentDocument!;
        doc.open();
        doc.write('<html lang="en"><p>We can speak about the simple test here.</p></html>');
        doc.close();
      });
    }
    for (const id of ['far', 'near']) {
      await page.locator(`#${id}`).scrollIntoViewIfNeeded();
      const word = page.frameLocator(`#${id}`).locator('cyren-w').filter({ hasText: 'simple' });
      await word.hover({ force: true });
      await expect(page.frameLocator(`#${id}`).locator('cyren-tip')).toBeAttached();
    }
  });

  test('never show a bubble together with the page', async ({ context }) => {
    const page = await open(context, `<iframe id="same" src="/inner"></iframe><iframe id="other" src="${OTHER}"></iframe>`);
    for (const id of ['same', 'other']) {
      await page.locator('#en cyren-w').first().hover({ force: true });
      await expect(page.locator('cyren-tip')).toBeAttached();
      await page.frameLocator(`#${id}`).locator('cyren-w').first().hover({ force: true });
      await expect(page.frameLocator(`#${id}`).locator('cyren-tip')).toBeAttached();
      await expect(page.locator('cyren-tip')).toHaveCount(0);
    }
  });
});

test.describe('the declared language of a page', () => {
  const ENGLISH = 'The large model can speak good English, and we like a big test.';
  const GERMAN = 'Das ist ein guter Tag, und wir gehen mit der Familie in die Stadt.';
  const TEXT = `<p id="en">${ENGLISH}</p><p id="de">${GERMAN}</p>`;
  const open = async (context: BrowserContext, settings: object, end: string): Promise<Page> => {
    const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
    await worker.evaluate((all) => chrome.storage.sync.set(all), {
      languages: [{ id: 'en', variant: 'en-us', on: true }, { id: 'de', variant: 'de-de', on: true }], ...settings,
    });
    await context.route(`${PAGE}slow.png`, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      await route.fulfill({ status: 404 }).catch(() => {});
    });
    await context.route(`${PAGE}declared`, (route) => route.fulfill({
      contentType: 'text/html', body: `<!doctype html><html lang="en"><body>${TEXT}${end}</body></html>` }));
    const page = await context.newPage();
    await page.goto(`${PAGE}declared`);
    return page;
  };
  const words = (page: Page, id: string) => page.locator(`#${id} cyren-w`);
  /** English text is still to be translated, so only the German one is respelled. */
  const waitsForTranslator = async (page: Page) => {
    await expect(words(page, 'de').first()).toBeAttached();
    await expect(words(page, 'en')).toHaveCount(0);
  };

  test('changes before the page has loaded', async ({ context }) => {
    await waitsForTranslator(await open(context, {}, `<img src="/slow.png"><script>setTimeout(() => { document.documentElement.lang = 'de'; }, 700);</script>`));
  });

  test('changes before the extension is switched on', async ({ context }) => {
    const page = await open(context, { enabled: false }, '');
    await page.waitForTimeout(1000);
    await page.evaluate(() => { document.documentElement.lang = 'de'; });
    await context.serviceWorkers()[0]!.evaluate(() => chrome.storage.sync.set({ enabled: true }));
    await waitsForTranslator(page);
  });

  test('is gone after the page was written anew', async ({ context }) => {
    const page = await open(context, {}, '');
    await expect(words(page, 'en').first()).toBeAttached();
    await page.evaluate((text) => {
      document.open();
      document.write(`<html><body>${text}</body></html>`);
      document.close();
    }, TEXT);
    for (const id of ['en', 'de']) await expect(words(page, id).first()).toBeAttached();
  });
});

test('Latin letters respell words of the same letters, in a colour from the start', async ({ context, extensionId }) => {
  const page = await context.newPage();
  await page.goto(PAGE);
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.locator('#scripts li[data-id="cyrillic"] input[type="checkbox"]').first().uncheck();
  await popup.getByRole('button', { name: '+ Add script' }).click();
  await popup.locator('#scripts .offers [data-id="latin"]').click();
  const word = page.locator('#en cyren-w').filter({ hasText: 'large' });
  await expect(word).toHaveAttribute('data-cyren', 'lardsch');
  await expect(word).toHaveAttribute('data-tinted', '');
  await popup.locator('#scripts li[data-id="latin"] select').selectOption('latin-turkish');
  await expect(word).toHaveAttribute('data-cyren', 'larc');
});

test('the introduction shows Latin letters in a colour', async ({ context, extensionId }) => {
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/welcome.html`);
  await page.locator('#more-scripts').click();
  await page.locator('input[value="latin"]').check();
  const word = page.locator('#sample cyren-w').first();
  await expect(word).toHaveAttribute('data-script', 'latin');
  await expect(word).toHaveAttribute('data-tinted', '');
  await expect.poll(() => page.evaluate(() => chrome.storage.sync.get())).toMatchObject({ scripts: [{ id: 'latin', variant: 'latin-german', tint: { strength: 50 } }] });
});
