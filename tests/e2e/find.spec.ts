import { type Page, expect } from '@playwright/test';
import { test } from './setup.ts';


/** Opens the search as far as the page can tell, and waits until every word is prepared. */
async function search(page: Page) {
  await page.evaluate(() => dispatchEvent(new KeyboardEvent('keydown', { key: 'f', ctrlKey: true })));
  await expect(page.locator('cyren-w[data-findable]').first()).toBeAttached();
  await expect(page.locator('cyren-w:not([data-findable], :dir(rtl))')).toHaveCount(0);
  // The widths are put right one step later.
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 50)));
}

/** Whether the browser finds a text from the start of the page on. */
const finds = (page: Page, text: string) => page.evaluate((text) => {
  getSelection()!.removeAllRanges();
  return (window as unknown as { find(text: string): boolean }).find(text);
}, text);

const add = (page: Page, html: string) => page.evaluate((html) => document.body.insertAdjacentHTML('beforeend', html), html);

const TEXT = 'The large model can speak good English, and most people like it.';

test('nothing is prepared before someone searches', async ({ page }) => {
  await page.keyboard.press('f');
  await page.keyboard.press('Control+b');
  await expect(page.locator('#en cyren-w').first()).toBeAttached();
  await expect(page.locator('cyren-w[data-findable]')).toHaveCount(0);
});

for (const key of ['F3', 'Control+f', 'Meta+g']) {
  test(`${key} prepares the words`, async ({ page }) => {
    await page.keyboard.press(key);
    await expect(page.locator('#en cyren-w[data-findable]').first()).toBeAttached();
  });
}

test('Ctrl+F prepares the words on a Russian keyboard as well', async ({ page }) => {
  await page.evaluate(() => dispatchEvent(new KeyboardEvent('keydown', { key: 'а', code: 'KeyF', ctrlKey: true })));
  await expect(page.locator('#en cyren-w[data-findable]').first()).toBeAttached();
});

test('both spellings of a word are found', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Firefox finds what CSS adds to a page, but not when a page asks for it');
  await add(page, `<p id="sought">${TEXT}</p>`);
  await expect(page.locator('#sought cyren-w').first()).toBeAttached();
  const respelled = await page.locator('#sought cyren-w').first().getAttribute('data-cyren');
  expect(await finds(page, respelled!)).toBe(false);
  await search(page);
  expect(await finds(page, respelled!)).toBe(true);
  expect(await finds(page, 'people')).toBe(true);
});

test('a page looks the same while someone searches', async ({ page }) => {
  await add(page, `<div id="sizes"><button>${TEXT}</button><button>The large model</button><button>most people</button><table><tr><td>${TEXT}</td><td>${TEXT}</td></tr></table>
    <p style="font: bold 30px/1.1 serif; letter-spacing: 3px; width: 300px">${TEXT}</p><p style="transform: scale(0.5)">${TEXT}</p><p dir="rtl" style="letter-spacing: 3px; width: 300px">${TEXT}</p></div>`);
  await expect(page.locator('#sizes p cyren-w').last()).toBeAttached();
  const look = () => page.evaluate(() => [...document.querySelectorAll('p, button, td, cyren-w')].map((e) => {
    const { x, y, width, height } = e.getBoundingClientRect();
    return { name: `${e.closest('p, button, td')!.outerHTML.slice(0, 40)} ${(e as HTMLElement).dataset.cyren}`, sizes: [x, y, width, height] };
  }));
  const before = await look();
  await search(page);
  const after = await look();
  expect(after.length).toBe(before.length);
  // Fractions of a pixel add up within a line.
  const moved = after.flatMap(({ name, sizes }, i) => (sizes.some((size, k) => Math.abs(size - before[i]!.sizes[k]!) > 1.5) ? [[name, before[i]!.sizes, sizes]] : []));
  expect(moved).toEqual([]);
});

test('Firefox has room for its marks under the words while someone searches', async ({ page, browserName }) => {
  test.skip(browserName !== 'firefox');
  await search(page);
  const [word, original] = await page.locator('#en cyren-w').first().evaluate((w) => [w, w.firstElementChild!].map((e) => {
    const { left, right, height } = e.getBoundingClientRect();
    return { left, right, height };
  }));
  expect(Math.abs(original!.left - word!.left)).toBeLessThan(0.5);
  expect(Math.abs(original!.right - word!.right)).toBeLessThan(0.5);
  // As high as the marks beside it.
  const beside = await page.locator('#en').evaluate((p) => {
    const range = document.createRange();
    range.setStart(p.querySelector('cyren-t')!.firstChild!, 0);
    range.setEnd(p.querySelector('cyren-t')!.firstChild!, 2);
    return range.getBoundingClientRect().height;
  });
  expect(Math.abs(original!.height - beside)).toBeLessThan(1);
  // Its own colour would cover the mark.
  const colour = () => page.locator('#en cyren-w').first().evaluate((w) => getComputedStyle(w, '::after').backgroundColor);
  await page.evaluate(() => getSelection()!.selectAllChildren(document.querySelector('#en')!));
  await expect(page.locator('#en cyren-w[data-selected]').first()).toBeAttached();
  expect(await colour()).toBe('rgba(0, 0, 0, 0)');
});

test('words in Firefox have an outline in the colour behind them while someone searches', async ({ page, browserName }) => {
  test.skip(browserName !== 'firefox');
  await add(page, `<div style="background: rgb(51, 102, 204)"><p id="blue" style="background: rgba(0, 0, 0, 0.1)">${TEXT}</p></div><p id="own" style="text-shadow: 2px 2px red">${TEXT}</p>`);
  await expect(page.locator('#own cyren-w').first()).toBeAttached();
  await search(page);
  const outline = (id: string) => page.locator(`${id} cyren-w`).first().evaluate((w) => getComputedStyle(w, '::after').textShadow);
  expect(await outline('#blue')).toContain('rgb(51, 102, 204) 1px 0px');
  // A shadow of the page stays.
  expect(await outline('#own')).toBe('rgb(255, 0, 0) 2px 2px 0px');
});

test('the original stays the text of the page while someone searches', async ({ page }) => {
  await add(page, `<p id="sought">${TEXT}</p>`);
  await expect(page.locator('#sought cyren-w').first()).toBeAttached();
  await search(page);
  expect(await page.evaluate(() => {
    const p = document.querySelector<HTMLElement>('#sought')!;
    getSelection()!.selectAllChildren(p);
    return [getSelection()!.toString(), p.innerText, p.textContent];
  })).toEqual([TEXT, TEXT, TEXT]);
});

test('links and buttons keep their names while someone searches', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'asks Chrome for the names');
  await add(page, `<a id="sought" href="#x">${TEXT}</a><button>${TEXT}</button>`);
  await expect(page.locator('button cyren-w').first()).toBeAttached();
  await search(page);
  // Asked of the browser itself, as Playwright works the names out in its own way.
  const devtools = await page.context().newCDPSession(page);
  const { nodes } = await devtools.send('Accessibility.getFullAXTree');
  const names = nodes.filter(({ role }) => /^(link|button)$/.test(role?.value)).map(({ name }) => name?.value).sort();
  expect(names).toEqual([TEXT, TEXT, 'simple link']);
});

test('text that comes later is prepared as well', async ({ page }) => {
  await search(page);
  await add(page, `<p id="later">${TEXT}</p>`);
  await expect(page.locator('#later cyren-w[data-findable]').first()).toBeAttached();
});

test('what is dragged shows the original while someone searches', async ({ page }) => {
  await search(page);
  const word = page.locator('#en cyren-o').first();
  const heights = await word.evaluate((source) => {
    const height = () => {
      const range = document.createRange();
      range.selectNodeContents(source);
      return Math.round(range.getBoundingClientRect().height);
    };
    document.dispatchEvent(new Event('dragstart'));
    return [height(), Math.round(source.parentElement!.parentElement!.getBoundingClientRect().height)];
  });
  expect(heights[0]).toBeGreaterThan(10);
  await expect(page.locator('html[data-cyren-native]')).toHaveCount(0);
});

test('words do not break, and a double click selects the original, while someone searches', async ({ page }) => {
  await expect(page.locator('#en cyren-w').first()).toBeAttached();
  // Kana can break between any two, and also after the original.
  await page.locator('#en cyren-w').evaluateAll((all) => all.forEach((w) => Object.assign((w as HTMLElement).dataset, { script: 'kana', cyren: 'らーじ' })));
  await search(page);
  for (let width = 90; width <= 200; width += 10) {
    await page.locator('#en').evaluate((p, w) => { (p as HTMLElement).style.width = `${w}px`; }, width);
    expect(await page.locator('#en cyren-w').evaluateAll((all) => all.filter((w) => new Set([...w.getClientRects()].map(({ top }) => top)).size > 1).length)).toBe(0);
  }
  const box = (await page.locator('#en cyren-w', { hasText: 'big' }).boundingBox())!;
  await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
  expect((await page.evaluate(() => getSelection()!.toString())).trim()).toBe('big');
});
