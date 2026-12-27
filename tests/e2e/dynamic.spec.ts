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

test('text written in the same tick as another change', async ({ page }) => {
  await put(page, `<p>${LINE}</p><p>${LINE}</p><p>${LINE}</p>`);
  await live(page).evaluate((e) => {
    const [a, b, c] = [...e.children] as HTMLElement[];
    const [first, second, third] = [a, b, c].map((p) => p!.firstChild as Text);
    first!.remove();
    first!.data = 'This is new.';
    a!.append(first!);
    b!.setAttribute('contenteditable', 'true');
    second!.data = 'This is new.';
    third!.remove();
    third!.data = '';
    c!.append(third!);
  });
  await settle(page);
  expect(await live(page).locator('p').allTextContents()).toEqual(['This is new.', 'This is new.', '']);
});

test('an element emptied and filled with the same node again', async ({ page }) => {
  await put(page, `<p>${LINE}</p>`);
  await live(page).evaluate((e) => {
    const p = e.firstElementChild!;
    const node = p.firstChild!;
    p.textContent = '';
    p.append(node);
  });
  await settle(page);
  expect(await text(page)).toBe(LINE);
  expect(await respelled(page, '#live')).toContain('big');
});

test('a respelled element moved into an editable area', async ({ page }) => {
  await put(page, `<p>${LINE}</p><div contenteditable="true"></div>`);
  await live(page).evaluate((e) => e.lastElementChild!.append(e.firstElementChild!));
  await settle(page);
  expect(await live(page).locator('div').innerHTML()).toBe(`<p>${LINE}</p>`);
});

test('text that grows with pauses', async ({ page }) => {
  await live(page).evaluate(async (e) => {
    e.innerHTML = '<p><b>And this is it.</b> </p>';
    const node = document.createTextNode('This');
    e.firstElementChild!.append(node);
    for (const [part, pause] of [[' is', 100], [' a big', 100], [' line', 700], [' of text', 900], [' for you.', 0]] as const) {
      await new Promise((resolve) => setTimeout(resolve, pause));
      node.data += part;
    }
  });
  expect(await text(page)).toBe('And this is it. This is a big line of text for you.');
});

test('lookups that fail for a while on a long page', async ({ page }) => {
  await page.evaluate(() => {
    window.lookupFailures = Infinity;
    setTimeout(() => { window.lookupFailures = 0; }, 2500);
  });
  // Each paragraph fills a batch of its own.
  await live(page).evaluate((e) => {
    e.innerHTML = ['rabbit', 'wood', 'lake', 'fox', 'milk'].map((w) => `<p>There is a ${w} here. ${'This is it. '.repeat(800)}</p>`).join('');
  });
  for (const [i, word] of ['rabbit', 'wood', 'lake', 'fox', 'milk'].entries()) {
    await live(page).locator('p').nth(i).evaluate((e) => e.scrollIntoView());
    await expect.poll(() => respelled(page, '#live'), { timeout: 12_000 }).toContain(word);
  }
});

test('a language declared later', async ({ page }) => {
  await put(page, '<p>We like the <i>milk</i> a lot.</p>');
  await live(page).locator('i').evaluate((e) => e.setAttribute('lang', 'fr'));
  await expect(live(page).locator('i cyren-w')).toHaveCount(0);
});

/** Changes the live area and lists the words that are respelled before the browser paints again. */
const beforePaint = (page: Page, change: (e: HTMLElement) => void) =>
  page.evaluate(async (source) => {
    const area = document.querySelector<HTMLElement>('#live')!;
    (new Function(`return ${source}`)() as typeof change)(area);
    await new Promise(requestAnimationFrame);
    return [...area.querySelectorAll('cyren-w')].map((w) => w.textContent);
  }, change.toString());

test('text that is replaced by the same text does not flicker', async ({ page }) => {
  const html = `<ul><li><input type="checkbox"> ${LINE}</li><li>We like <b>the lake</b>.</li></ul>`;
  await put(page, html);
  const words = await respelled(page, '#live');
  expect(await beforePaint(page, (e) => { e.innerHTML = '<ul><li><input type="checkbox" checked> This is a big line of text for you.</li><li>We like <b>the lake</b>.</li></ul>'; })).toEqual(words);
  await settle(page);
  expect(await respelled(page, '#live')).toEqual(words);
  expect(await beforePaint(page, (e) => { e.firstElementChild!.replaceWith(e.firstElementChild!.cloneNode(true)); })).toEqual(words);
  await page.evaluate(() => window.respeller.stop());
  expect(await live(page).innerHTML()).toBe(html.replace('type="checkbox"', 'type="checkbox" checked=""'));
});

test('new text and text that only looks familiar wait as before', async ({ page }) => {
  await put(page, `<p>${LINE}</p>`);
  // Nothing was replaced, so this may be the beginning of a longer text.
  expect(await beforePaint(page, (e) => { e.append(e.firstElementChild!.textContent!); })).toHaveLength((await respelled(page, '#live')).length);
  await settle(page);
  expect(await beforePaint(page, (e) => { e.innerHTML = '<p>We like the lake.</p>'; })).toEqual([]);
  await expect.poll(() => respelled(page, '#live')).toContain('lake');
});

test('a page that puts its own content back does not freeze', async ({ page }) => {
  await put(page, `<p>${LINE}</p><section><p>${LINE}</p></section>`);
  const resets = page.evaluate(async () => {
    const [first, second] = [document.querySelector<HTMLElement>('#live > p')!, document.querySelector<HTMLElement>('#live > section')!];
    let count = 0;
    const html = '<b>This is a big line of text for you.</b>';
    const guard = () => { if (first.innerHTML !== html) { count++; first.innerHTML = html; } };
    new MutationObserver(guard).observe(first, { childList: true, subtree: true });
    new MutationObserver(() => requestAnimationFrame(() => {
      if (second.querySelector('cyren-t')) { count++; second.innerHTML = '<p>This is a big line of text for you.</p>'; }
    })).observe(second, { childList: true, subtree: true });
    guard();
    await new Promise((resolve) => setTimeout(resolve, 2000));
    return count;
  });
  const result = await Promise.race([resets, new Promise((resolve) => setTimeout(resolve, 8000, 'frozen'))]);
  expect(result).not.toBe('frozen');
  // Without a limit there is one round per frame.
  expect(result).toBeLessThan(50);
});

test('settings changed while text grows', async ({ page }) => {
  await live(page).evaluate(async (e) => {
    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    e.innerHTML = '<p>This</p>';
    const node = e.querySelector('p')!.firstChild as Text;
    for (const part of [' is', ' a big line', ' of']) { await wait(100); node.data += part; }
    void window.chooseParts({ code: true });
    // Longer than text has to be unchanged when it did not grow.
    for (const part of [' text for you', ' and it', ' is good.']) { await wait(400); node.data += part; }
  });
  expect(await text(page)).toBe('This is a big line of text for you and it is good.');
  await expect.poll(() => respelled(page, '#live'), { timeout: 8000 }).toContain('big');
});

test('text that already grows at the start', async ({ page }) => {
  await live(page).evaluate(async (e) => {
    window.respeller.stop();
    const node = document.createTextNode('We like a big');
    e.append(node);
    void window.startAgain();
    for (const part of [' line', ' of', ' good', ' text.']) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      node.data += part;
    }
  });
  expect(await text(page)).toBe('We like a big line of good text.');
});

test('text replaced by the same text and then continued', async ({ page }) => {
  await put(page, LINE);
  await live(page).evaluate(async (e) => {
    const node = document.createTextNode(e.textContent!);
    e.replaceChildren(node);
    for (const part of [' And it', ' is good.']) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      node.data += part;
    }
  });
  expect(await text(page)).toBe(`${LINE} And it is good.`);
});

test('a role that makes an element a text field later', async ({ page }) => {
  await put(page, `<p>${LINE}</p>`);
  await live(page).evaluate((e) => e.firstElementChild!.setAttribute('role', 'textbox'));
  await expect(live(page).locator('cyren-t')).toHaveCount(0);
  expect(await live(page).innerHTML()).toBe(`<p role="textbox">${LINE}</p>`);
});

test('a new element beside text that is due', async ({ page }) => {
  await live(page).evaluate(async (e) => {
    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    e.innerHTML = '<p>And we like the lake. </p>';
    await wait(100);
    const bold = document.createElement('b');
    bold.textContent = 'This is a big';
    e.firstElementChild!.append(bold);
    for (const part of [' line', ' of', ' good', ' text.']) { await wait(170); (bold.firstChild as Text).data += part; }
  });
  expect(await text(page)).toBe('And we like the lake. This is a big line of good text.');
});

test('settings changed right after an element was added', async ({ page }) => {
  await live(page).evaluate(async (e) => {
    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    e.innerHTML = '<p>This is a big</p>';
    await wait(50);
    void window.chooseParts({ code: true });
    await wait(100);
    (e.querySelector('p')!.firstChild as Text).data += ' line of text.';
  });
  expect(await text(page)).toBe('This is a big line of text.');
});

test('two areas replaced one after the other do not flicker', async ({ page }) => {
  await put(page, `<p>${LINE}</p><p>We like the lake.</p>`);
  const words = await respelled(page, '#live');
  const now = await live(page).evaluate(async (e) => {
    for (const p of [...e.children]) {
      const fresh = document.createElement('p');
      fresh.textContent = p.textContent;
      p.replaceWith(fresh);
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    return [...e.querySelectorAll('cyren-w')].map((w) => w.textContent);
  });
  expect(now).toEqual(words);
});

// Every sequence also runs on a detached copy, which the extension never touches.
test('random changes give the same page as without the extension', async ({ page }) => {
  const differences = await page.evaluate(async () => {
    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    const lines = ['This is a big line.', 'We like the lake.', 'And it is good milk.', 'Der Hund ist nicht hier.', ''];
    const world = () => {
      const root = document.createElement('section');
      root.innerHTML = '<p>This is <b>a big</b> day.</p><p>We saw the <i>fox</i> and it ran.</p><div>And then we left.</div>';
      const texts: Text[] = [];
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) texts.push(walker.currentNode as Text);
      return { root, texts, elements: [...root.querySelectorAll('p, b, i, div')] };
    };
    type World = ReturnType<typeof world>;

    const pairs = await Promise.all(Array.from({ length: 120 }, async (_, run) => {
      let seed = run + 1;
      const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
      const [real, plain] = [world(), world()];
      document.querySelector('#live')!.append(real.root);
      await wait(random(2) * 400);
      const steps: string[] = [];
      for (let i = 0; i < 6; i++) {
        const [kind, t, other, e, line] = [random(9), random(real.texts.length), random(real.texts.length), random(real.elements.length), lines[random(lines.length)]!];
        steps.push([kind, t, other, e, line].join(','));
        const same = plain.elements[e]!.textContent;
        for (const w of [real, plain] satisfies World[]) {
          const [text, near, element] = [w.texts[t]!, w.texts[other]!, w.elements[e]!];
          if (kind === 0) text.data = line;
          else if (kind === 1) text.remove();
          else if (kind === 2) element.append(text);
          else if (kind === 3 && text !== near) near.after(text);
          else if (kind === 4 && text !== near) near.before(text);
          else if (kind === 5) element.toggleAttribute('contenteditable');
          else if (kind === 6) w.root.append(element);
          else if (kind === 7) element.remove();
          else if (kind === 8) {
            element.textContent = same;
            if (element.firstChild) w.texts[t] = element.firstChild as Text;
          }
        }
        const pause = random(4);
        if (pause > 1) await wait(pause === 2 ? 10 : 400);
      }
      return { real, plain, steps, run };
    }));
    await wait(600);
    const wrong = pairs.filter(({ real, plain }) => real.root.textContent !== plain.root.textContent);
    window.respeller.stop();
    const left = pairs.filter(({ real, plain }) => real.root.innerHTML !== plain.root.innerHTML);
    return [...wrong, ...left].map(({ run, steps, real, plain }) => `${run} [${steps.join(' ; ')}] ${real.root.innerHTML} != ${plain.root.innerHTML}`);
  });
  expect(differences).toEqual([]);
});

test('text survives a page that normalizes it, also in a part it then removes', async ({ page }) => {
  const TEXT = 'The large model can speak good English.';
  await page.evaluate((text) => { document.querySelector('#live')!.innerHTML = `<p id="a">${text}</p><p id="b">${text}</p>`; }, TEXT);
  await expect(page.locator('#b cyren-w').first()).toBeAttached();
  const texts = await page.evaluate(async () => {
    const [a, b] = ['#a', '#b'].map((id) => document.querySelector(id)!);
    a!.normalize();
    const during = a!.textContent;
    b!.normalize();
    b!.remove();
    await new Promise((resolve) => setTimeout(resolve, 0));
    return [during, a!.textContent, b!.innerHTML];
  });
  expect(texts).toEqual([TEXT, TEXT, TEXT]);
  await expect(page.locator('#a cyren-w').first()).toBeAttached();
  // Removing only the text node still removes the text.
  await page.evaluate(() => { const a = document.querySelector('#a')!; a.removeChild(a.firstChild!); });
  await expect(page.locator('#a')).toHaveText('');
});

test('a selection survives normalize()', async ({ page }) => {
  await expect(page.locator('#en cyren-w').first()).toBeAttached();
  expect(await page.evaluate(async () => {
    const p = document.querySelector('#en')!;
    getSelection()!.selectAllChildren(p);
    p.normalize();
    await new Promise((resolve) => setTimeout(resolve, 0));
    return getSelection()!.toString() === p.textContent;
  })).toBe(true);
});

test('normalizing a long page asks for the selection only a few times', async ({ page }) => {
  await page.evaluate(() => {
    document.querySelector('#live')!.innerHTML = '<p>This is a good test of it.</p>'.repeat(300);
  });
  await expect(page.locator('#live p:last-child cyren-w').first()).toBeAttached();
  const [asked, text] = await page.evaluate(async () => {
    const live = document.querySelector('#live')!;
    let count = 0;
    const { getSelection } = document;
    document.getSelection = () => { count++; return getSelection.call(document); };
    live.normalize();
    await new Promise((resolve) => setTimeout(resolve, 0));
    return [count, live.textContent] as const;
  });
  expect(text).toBe('This is a good test of it.'.repeat(300));
  expect(asked).toBeLessThan(10);
});

/** Fills the page with long parts and notes the order in which they are first respelled. */
const fillParts = (page: Page, style = '') => page.evaluate((css) => {
  const live = document.querySelector('#live')!;
  const order: string[] = ((window as any).order = []);
  new MutationObserver((records) => {
    for (const { target } of records) {
      const id = (target as Element).closest?.('#live > div')?.id;
      if (id && !order.includes(id) && document.querySelector(`#${id} cyren-w`)) order.push(id);
    }
  }).observe(live, { childList: true, subtree: true });
  const words = ['table', 'house', 'river', 'garden', 'music'];
  // A word of its own for each paragraph, so that every batch has to wait for the dictionary.
  const unique = (n: number) => `q${String(n).padStart(3, '0').replace(/\d/g, (d) => 'abcdefghij'[Number(d)]!)}`;
  live.innerHTML = words.map((word, i) => `<div id="part${i}" style="${css}">${Array.from({ length: 100 }, (_, n) => `<p>This is the ${word} that we can speak about, and it is good. ${unique(i * 100 + n)}</p>`).join('')}</div>`).join('');
  document.querySelector('#part3')!.scrollIntoView();
}, style);
const orderOf = (page: Page): Promise<string[]> => page.evaluate(() => (window as any).order);

test('text in view comes before the rest', async ({ page }) => {
  await fillParts(page);
  await expect(page.locator('#part3 cyren-w').first()).toBeAttached({ timeout: 15_000 });
  await page.evaluate(() => scrollTo(0, 0));
  await expect(page.locator('#part0 cyren-w').first()).toBeAttached({ timeout: 15_000 });
  const order = await orderOf(page);
  expect([order[0], order.at(-1)]).toEqual(['part3', 'part0']);
});

test('the order follows a reader who scrolls away', async ({ page }) => {
  await page.evaluate(() => { window.lookupDelay = 400; });
  await fillParts(page);
  // From within the page, as the next batches would be done before a call from outside arrives.
  const endIsDone = await page.evaluate(async () => {
    const appears = async (selector: string) => {
      while (!document.querySelector(`${selector} cyren-w`)) await new Promise((resolve) => setTimeout(resolve, 10));
    };
    await appears('#part3');
    scrollTo(0, 0);
    await appears('#part0 p:first-child');
    return document.querySelector('#part4 p:last-child cyren-w') !== null;
  });
  // Seen from where the reader was before, the end is nearer than the beginning.
  expect(endIsDone).toBe(false);
});

test('text in elements without a box of their own counts as in view', async ({ page }) => {
  await page.addStyleTag({ content: '#part3 p { display: contents }' });
  await fillParts(page);
  await expect(page.locator('#part3 cyren-w').first()).toBeAttached({ timeout: 15_000 });
  expect((await orderOf(page))[0]).toBe('part3');
});

test('areas that the browser skips are not measured', async ({ page }) => {
  await page.evaluate(() => {
    const measured: string[] = ((window as any).measured = []);
    const { getBoundingClientRect } = Element.prototype;
    Element.prototype.getBoundingClientRect = function () {
      const part = this.closest('#live > div');
      if (part && part !== this) measured.push(part.id);
      return getBoundingClientRect.call(this);
    };
  });
  await fillParts(page, 'content-visibility: auto; contain-intrinsic-size: auto 5000px');
  await expect(page.locator('#part3 cyren-w').first()).toBeAttached({ timeout: 15_000 });
  expect((await orderOf(page))[0]).toBe('part3');
  const measured: string[] = await page.evaluate(() => (window as any).measured);
  expect(measured).toContain('part3');
  expect(measured).not.toContain('part0');
  await page.evaluate(() => scrollTo(0, 0));
  await expect(page.locator('#part0 cyren-w').first()).toBeAttached({ timeout: 15_000 });
});

test('another minimum match reaches the text in view before the rest is done', async ({ page }) => {
  await page.evaluate(() => { window.lookupDelay = 400; });
  await fillParts(page);
  // From within the page, as the next batches would be done before a call from outside arrives.
  const state = await page.evaluate(async () => {
    const has = (selector: string, word: string) =>
      [...document.querySelectorAll(`${selector} cyren-w`)].some((w) => w.textContent === word);
    const appears = async (selector: string, word: string) => {
      while (!has(selector, word)) await new Promise((resolve) => setTimeout(resolve, 10));
    };
    await appears('#part3', 'good');
    const before = has('#part3', 'the');
    void window.chooseMatch(70);
    await appears('#part3', 'the');
    return { before, restIsDone: has('#part0', 'good') };
  });
  expect(state).toEqual({ before: false, restIsDone: false });
  await page.evaluate(() => scrollTo(0, 0));
  await expect(page.locator('#part0 cyren-w', { hasText: /^the$/ }).first()).toBeAttached({ timeout: 15_000 });
});

test('another minimum match while text grows', async ({ page }) => {
  await live(page).evaluate(async (e) => {
    window.respeller.stop();
    const node = document.createTextNode('We like a big');
    e.append(node);
    void window.startAgain();
    void window.chooseMatch(70);
    for (const part of [' line', ' of', ' good', ' text.']) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      node.data += part;
    }
  });
  expect(await text(page)).toBe('We like a big line of good text.');
});

const wordsIn = (page: Page, selector: string) => page.locator(`${selector} cyren-w`).count();
/** Long enough for everything that is going to happen without the reader doing anything. */
const settled = async (page: Page) => {
  await expect(page.locator('#part3 cyren-w').first()).toBeAttached({ timeout: 15_000 });
  await page.waitForTimeout(1000);
};

test('text far from the view waits until the reader comes closer', async ({ page }) => {
  await fillParts(page);
  await settled(page);
  expect(await wordsIn(page, '#part0')).toBe(0);
  // A view ahead is ready before it is seen.
  const ahead = await page.evaluate(() => [...document.querySelectorAll('#live p')].filter((p) => {
    const { top, bottom } = p.getBoundingClientRect();
    return bottom > -innerHeight * 0.9 && top < innerHeight * 1.9 && !p.querySelector('cyren-w');
  }).length);
  expect(ahead).toBe(0);
  await page.evaluate(() => scrollTo(0, 0));
  await expect(page.locator('#part0 p').first().locator('cyren-w').first()).toBeAttached();
  await page.waitForTimeout(500);
  expect(await wordsIn(page, '#part1 p:nth-child(50)')).toBe(0);
});

test('text far from the view waits even if it is noticed a moment before the rest', async ({ page }) => {
  await page.evaluate(() => {
    const now = performance.now.bind(performance);
    let passed = 0;
    // Time goes by while changes are noted. Timers come a little early, seen from the last of them.
    performance.now = () => {
      if (passed === 0) setTimeout(() => { passed = 0; });
      return now() + (passed += 20);
    };
  });
  await fillParts(page);
  await settled(page);
  expect(await wordsIn(page, '#part0')).toBe(0);
});

test('far text without a box of its own is respelled on arrival', async ({ page }) => {
  await page.addStyleTag({ content: '#part0 p { display: contents }' });
  await fillParts(page);
  await settled(page);
  expect(await wordsIn(page, '#part0')).toBe(0);
  await page.evaluate(() => scrollTo(0, 0));
  await expect(page.locator('#part0 cyren-w').first()).toBeAttached();
});

test('folded text is respelled when it is opened', async ({ page }) => {
  await fillParts(page);
  await page.evaluate(() => {
    document.querySelector('#part3')!.insertAdjacentHTML('afterbegin', '<details><summary>More</summary><p id="folded">This is the house that we can speak about, and it is good.</p></details><p id="hidden" hidden>This is the house that we can speak about, and it is good.</p>');
    // A small change would be handled at once, so all the text moves with it.
    const live = document.querySelector('#live')!;
    live.append(...live.children);
    document.querySelector('#part3')!.scrollIntoView();
  });
  await settled(page);
  expect(await wordsIn(page, '#folded') + await wordsIn(page, '#hidden')).toBe(0);
  await page.evaluate(() => {
    document.querySelector('details')!.open = true;
    document.querySelector<HTMLElement>('#hidden')!.hidden = false;
    document.querySelector('details')!.scrollIntoView();
  });
  await expect(page.locator('#folded cyren-w').first()).toBeAttached();
  await expect(page.locator('#hidden cyren-w').first()).toBeAttached();
});

test('text in an area that scrolls by itself', async ({ page }) => {
  await page.addStyleTag({ content: '#live { height: 400px; overflow: auto }' });
  await fillParts(page);
  await settled(page);
  expect(await wordsIn(page, '#part0')).toBe(0);
  await live(page).evaluate((e) => e.scrollTo(0, 0));
  await expect(page.locator('#part0 cyren-w').first()).toBeAttached();
});

test('far text in a shadow root', async ({ page }) => {
  await fillParts(page);
  await page.evaluate(() => {
    const host = document.createElement('div');
    host.id = 'host';
    host.attachShadow({ mode: 'open' }).innerHTML = '<p>This is the house that we can speak about, and it is good.</p>'.repeat(200);
    document.querySelector('#part0')!.prepend(host);
    document.querySelector('#part3')!.scrollIntoView();
  });
  await settled(page);
  expect(await wordsIn(page, '#host')).toBe(0);
  await page.evaluate(() => scrollTo(0, 0));
  await expect(page.locator('#host cyren-w').first()).toBeAttached();
});

test('another minimum match reaches text that was left behind', async ({ page }) => {
  await fillParts(page);
  await page.evaluate(() => scrollTo(0, 0));
  const the = page.locator('#part0 cyren-w', { hasText: /^the$/ });
  await expect(page.locator('#part0 cyren-w').first()).toBeAttached();
  await page.evaluate(() => document.querySelector('#part3')!.scrollIntoView());
  await settled(page);
  await page.evaluate(() => window.chooseMatch(70));
  await expect(page.locator('#part3 cyren-w', { hasText: /^the$/ }).first()).toBeAttached();
  await expect(the).toHaveCount(0);
  await page.evaluate(() => scrollTo(0, 0));
  await expect(the.first()).toBeAttached();
});

test('far text that changes meanwhile', async ({ page }) => {
  await fillParts(page);
  await settled(page);
  await page.evaluate(() => {
    document.querySelector('#part0 p')!.firstChild!.nodeValue = 'We like the river a lot, and that is good.';
    document.querySelector('#part0 p:nth-child(2)')!.remove();
  });
  await page.waitForTimeout(500);
  await page.evaluate(() => scrollTo(0, 0));
  await expect(page.locator('#part0 p').first()).toHaveText('We like the river a lot, and that is good.');
  await expect(page.locator('#part0 p').first().locator('cyren-w').first()).toBeAttached();
  await expect(page.locator('#part0 p').nth(1).locator('cyren-w').first()).toBeAttached();
});

test('text being read stays in place while text above it is respelled', async ({ page }) => {
  // Respelled words are made wide, so that every paragraph above grows by lines.
  await page.addStyleTag({ content: '#live p { width: 300px } #live cyren-w { letter-spacing: 6px }' });
  await fillParts(page);
  await settled(page);
  const moved = await page.evaluate(async () => {
    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    let most = 0;
    for (let i = 0; i < 12; i++) {
      scrollBy(0, -400);
      await new Promise(requestAnimationFrame);
      const seen = [...document.querySelectorAll('#live p')].find((p) => p.getBoundingClientRect().top >= 0)!;
      const { top } = seen.getBoundingClientRect();
      await wait(250);
      most = Math.max(most, Math.abs(seen.getBoundingClientRect().top - top));
    }
    return most;
  });
  expect(moved).toBeLessThan(5);
});

test('a page that the browser translates', async ({ page }) => {
  await put(page, `<p>${LINE}</p>`);
  const root = page.locator('html');
  await root.evaluate((e) => e.setAttribute('lang', 'en-GB'));
  await settle(page);
  await expect(live(page).locator('cyren-w').first()).toBeAttached();

  // Browsers declare the new language first, then collect the text.
  expect(await live(page).evaluate(async (e) => {
    document.documentElement.lang = 'de';
    await Promise.resolve();
    return e.innerHTML;
  })).toBe(`<p>${LINE}</p>`);
  await settle(page);
  await expect(page.locator('cyren-w')).toHaveCount(0);
  // New settings must not start over with text that is still to be translated.
  await page.evaluate(() => window.chooseParts({ links: false }));
  await settle(page);
  await expect(page.locator('cyren-w')).toHaveCount(0);

  await root.evaluate((e) => e.setAttribute('lang', 'en'));
  await expect(live(page).locator('cyren-w').first()).toBeAttached();
  expect(await live(page).locator('cyren-t').first().getAttribute('translate')).toBeNull();

  // A translator always declares a language.
  await root.evaluate((e) => e.removeAttribute('lang'));
  await settle(page);
  await expect(live(page).locator('cyren-w').first()).toBeAttached();
});
