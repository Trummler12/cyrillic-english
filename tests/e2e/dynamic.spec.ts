// What pages do to their own text while it is respelled.
import { expect, type Page } from '@playwright/test';
import { respelled, test } from './setup.ts';

const LINE = 'This is a big line of text for you.';
const live = (page: Page) => page.locator('#live');
const text = (page: Page) => live(page).evaluate((e) => e.textContent);

/** Puts HTML into the live area and waits until it is respelled. */
async function put(page: Page, html: string): Promise<void> {
  await live(page).evaluate((e, value) => { e.innerHTML = value; }, html);
  await expect(live(page).locator('cyren-w').first()).toBeAttached();
}
/** Long enough for the extension to react, for checks that something does not happen. */
const settle = (page: Page) => page.waitForTimeout(500);

test('words between inline elements and at line breaks', async ({ page }) => {
  await put(page, 'I like <b>big</b> <i>dogs</i>, <a>cats</a>, <a>birds</a> and fish.');
  await expect.poll(() => respelled(page, '#live')).toEqual(expect.arrayContaining(['big', 'dogs', 'cats']));
  await put(page, '<p>We went down the road<br>and we looked at the lake<br>before we left.</p>');
  await expect.poll(() => respelled(page, '#live')).toEqual(expect.arrayContaining(['road', 'and', 'lake', 'before']));
  await put(page, '<p>It was a big hit.<sup>[1]</sup><span>Then we left.</span></p>');
  await expect.poll(() => respelled(page, '#live')).toEqual(expect.arrayContaining(['hit', 'left']));
});

test('links laid out as separate boxes', async ({ page }) => {
  await put(page, '<nav style="display: flex"><a>Home</a><a>Big</a><a>Time</a></nav><p>This is it.</p>');
  await expect.poll(() => respelled(page, '#live nav')).toEqual(['Home', 'Big', 'Time']);
});

test('parts of one word stay as they are', async ({ page }) => {
  await put(page, `<p><span style="float: left">T</span>all <b>b</b>ig <code>get</code>s. ${LINE}</p>`);
  await settle(page);
  const words = await respelled(page, '#live');
  for (const part of ['T', 'all', 'b', 'ig', 's']) expect(words).not.toContain(part);
});

test('a text node that comes back later', async ({ page }) => {
  await put(page, LINE);
  await page.evaluate(async () => {
    const home = document.querySelector('#live')!;
    const node = home.firstChild!;
    node.remove();
    await new Promise((resolve) => setTimeout(resolve, 50));
    home.append(node);
  });
  expect(await text(page)).toBe(LINE);
  await expect(live(page).locator('cyren-w').first()).toBeAttached();
});

test('an element that comes back later', async ({ page }) => {
  await put(page, `<p>${LINE}</p>`);
  const detached = await page.evaluate(async () => {
    const p = document.querySelector('#live p')!;
    p.remove();
    await new Promise((resolve) => setTimeout(resolve, 50));
    const html = p.innerHTML;
    document.querySelector('#live')!.append(p);
    return html;
  });
  expect(detached).toBe(LINE);
  await expect(live(page).locator('cyren-w').first()).toBeAttached();
  expect(await text(page)).toBe(LINE);
});

test('emptying a text node', async ({ page }) => {
  await put(page, LINE);
  await live(page).evaluate((e) => { (e.firstChild as Text).data = ''; });
  await expect(live(page)).toHaveText('');
});

test('a text node moved without its element', async ({ page }) => {
  await put(page, `<span>${LINE}</span>`);
  await live(page).evaluate((e) => {
    const span = e.firstChild as Element;
    const bold = document.createElement('b');
    const node = span.firstChild!;
    span.after(bold);
    bold.append(node);
  });
  await expect(live(page).locator('b')).toHaveText(LINE);
  await expect(live(page).locator('span')).toHaveText('');
});

test('a node inserted right after a text node', async ({ page }) => {
  await put(page, LINE);
  await live(page).evaluate((e) => (e.firstChild as Text).after(document.createElement('hr'), 'END'));
  await expect.poll(() => text(page)).toBe(`${LINE}END`);
});

test('text streamed into one node', async ({ page }) => {
  const parts = ['This is ', 'a big ', 'line of ', 'text ', 'for you.'];
  await page.evaluate(async (all) => {
    const node = document.createTextNode('');
    document.querySelector('#live')!.append(node);
    for (const part of all) {
      node.appendData(part);
      await new Promise((resolve) => setTimeout(resolve, 60));
    }
  }, parts);
  await expect(live(page).locator('cyren-w').first()).toBeAttached();
  expect(await text(page)).toBe(parts.join(''));
});

test('an area that becomes editable', async ({ page }) => {
  await put(page, `<p>${LINE}</p>`);
  const p = live(page).locator('p');
  await p.evaluate((e) => e.setAttribute('contenteditable', 'true'));
  await expect.poll(() => p.innerHTML()).toBe(LINE);
  await p.evaluate((e) => e.setAttribute('contenteditable', 'false'));
  await expect(p.locator('cyren-w').first()).toBeAttached();
});

test('the page still sees its own elements as click targets', async ({ page }) => {
  await put(page, '<p><a href="#x">This is a big link for you</a></p><button>Save the big file for me</button>');
  await expect(live(page).locator('button cyren-w').first()).toBeAttached();
  await page.evaluate(() => {
    const seen: string[] = [];
    Object.assign(window, { seen });
    document.addEventListener('click', (e) => seen.push((e.target as Element).tagName));
  });
  for (const place of ['a', 'button']) {
    const box = (await live(page).locator(`${place} cyren-w`, { hasText: 'big' }).boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  }
  expect(await page.evaluate(() => (window as unknown as { seen: string[] }).seen)).toEqual(['A', 'BUTTON']);
});

test('changes during a lookup do not leave the rest behind', async ({ page }) => {
  await page.evaluate(() => { window.lookupDelay = 300; });
  await live(page).evaluate((e) => { e.innerHTML = '<p>We saw a rabbit and a <b>fox</b> in the wood. <span>loading</span></p>'; });
  await page.waitForFunction(() => window.lookupsRunning > 0);
  await live(page).evaluate((e) => {
    e.querySelector('span')!.remove();
    e.querySelector('b')!.firstChild!.nodeValue = 'cat';
  });
  await expect.poll(() => respelled(page, '#live')).toEqual(expect.arrayContaining(['rabbit', 'cat', 'and', 'wood']));
});

test('a cloned paragraph is restored as well', async ({ page }) => {
  await put(page, `<p>${LINE}</p>`);
  await live(page).evaluate((e) => e.append(e.firstElementChild!.cloneNode(true)));
  await settle(page);
  await page.evaluate(() => window.respeller.stop());
  expect(await live(page).innerHTML()).toBe(`<p>${LINE}</p><p>${LINE}</p>`);
});

test('a new body element', async ({ page }) => {
  await page.evaluate((line) => {
    const body = document.createElement('body');
    body.innerHTML = `<p id="live">${line}</p>`;
    document.body.replaceWith(body);
  }, LINE);
  await expect(live(page).locator('cyren-w').first()).toBeAttached();
});

test('removed parts of the page can be freed', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'needs the DevTools protocol');
  await page.evaluate(() => Object.assign(window, { views: [] }));
  for (let i = 0; i < 5; i++) {
    await put(page, `<section><p>${LINE} ${i}</p></section>`);
    await page.evaluate(() => (window as unknown as { views: WeakRef<Element>[] }).views.push(new WeakRef(document.querySelector('#live section')!)));
  }
  await live(page).evaluate((e) => e.replaceChildren());
  await settle(page);
  const devtools = await page.context().newCDPSession(page);
  await devtools.send('HeapProfiler.collectGarbage');
  expect(await page.evaluate(() => (window as unknown as { views: WeakRef<Element>[] }).views.filter((v) => v.deref()).length)).toBe(0);
});

test('inline elements in another declared language', async ({ page }) => {
  await put(page, '<p>We like <i lang="fr">pain</i> and the <i lang="de">Rat</i> a lot, and <i lang="en-GB">milk</i> too.</p>');
  await expect.poll(() => respelled(page, '#live')).toEqual(expect.arrayContaining(['like', 'lot', 'milk']));
  expect(await respelled(page, '#live')).not.toEqual(expect.arrayContaining(['pain']));
  expect(await respelled(page, '#live')).not.toEqual(expect.arrayContaining(['Rat']));
});

test('a double click selects the original word', async ({ page }) => {
  await put(page, `<p>${LINE}</p>`);
  const box = (await live(page).locator('cyren-w', { hasText: 'big' }).boundingBox())!;
  await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
  expect((await page.evaluate(() => getSelection()!.toString())).trim()).toBe('big');
});

test('a copy hands over the page as it was and keeps the selection', async ({ page }) => {
  await put(page, `<p>${LINE} <b>${LINE}</b></p>`);
  const [before, during, after] = await page.evaluate(async () => {
    const p = document.querySelector('#live p')!;
    const words = p.querySelectorAll('cyren-w');
    // From the middle of one word to the middle of another.
    getSelection()!.setBaseAndExtent(words[2]!.firstChild!.firstChild!, 1, words[words.length - 2]!.firstChild!.firstChild!, 2);
    const state = () => {
      const box = document.createElement('div');
      box.append(getSelection()!.getRangeAt(0).cloneContents());
      return { text: getSelection()!.toString(), ours: box.querySelectorAll('cyren-t').length };
    };
    const first = state();
    document.dispatchEvent(new Event('copy'));
    const second = state();
    await new Promise((resolve) => setTimeout(resolve, 50));
    return [first, second, state()];
  });
  expect(before!.ours).toBeGreaterThan(0);
  expect(during).toEqual({ text: before!.text, ours: 0 });
  expect(after).toEqual(before);
});

test('selecting and copying a whole paragraph', async ({ page }) => {
  await put(page, `<p>${LINE}</p>`);
  const texts = await page.evaluate(async () => {
    getSelection()!.selectAllChildren(document.querySelector('#live p')!);
    const read = () => getSelection()!.toString();
    const before = read();
    document.dispatchEvent(new Event('copy'));
    const during = read();
    await new Promise((resolve) => setTimeout(resolve, 50));
    return [before, during, read()];
  });
  expect(texts).toEqual([LINE, LINE, LINE]);
});

test('respelled HTML that the page writes back', async ({ page }) => {
  await put(page, `<p>${LINE}</p>`);
  await live(page).evaluate((e) => { e.innerHTML += '<p>And this is more.</p>'; });
  await expect(live(page).locator('p').nth(1).locator('cyren-w').first()).toBeAttached();
  await page.evaluate(() => window.respeller.stop());
  expect(await live(page).innerHTML()).toBe(`<p>${LINE}</p><p>And this is more.</p>`);
});

test('a lookup that fails is tried again', async ({ page }) => {
  await page.evaluate(() => { window.lookupFailures = 1; });
  await live(page).evaluate((e) => { e.innerHTML = '<p>There is a rabbit in the wood.</p>'; });
  await expect.poll(() => respelled(page, '#live')).toContain('rabbit');
});

test('the bubble goes away with its word', async ({ page }) => {
  await put(page, `<p>${LINE}</p>`);
  await live(page).locator('cyren-w', { hasText: 'big' }).hover({ force: true });
  await expect(page.locator('cyren-tip .box')).toBeVisible();
  await live(page).evaluate((e) => e.replaceChildren());
  await expect(page.locator('cyren-tip')).toHaveCount(0);
});
