import { expect } from '@playwright/test';
import { FIXTURE, ORIGINAL } from './fixture.ts';
import { STRONGEST_TINT, SUGGESTED_TINT } from '../../src/shared/config.ts';
import { respelled, shown, test } from './setup.ts';

test('respells English and nothing else', async ({ page }) => {
  expect(await shown(page, '#en')).toContain('лардж');
  expect(await shown(page, '#inline a')).toEqual(['симпал', 'линк']);
  for (const id of ['#de', '#code', '#input']) expect(await shown(page, id)).toEqual([]);
});

test('takes the space of the respelling, not of the original', async ({ page }) => {
  const word = page.locator('#en cyren-w').first();
  expect((await word.boundingBox())!.width).toBeGreaterThan(20);
  expect((await word.locator('cyren-o').boundingBox())?.width ?? 0).toBe(0);
});

test('keeps the lines as high as they were, however the page gives their height', async ({ page }) => {
  for (const height of ['normal', '1.4', '1.4em', '22px', '16px']) {
    const [before, after] = await page.evaluate((lineHeight) => {
      const p = document.querySelector<HTMLElement>('#en')!;
      p.style.lineHeight = lineHeight;
      const one = document.createElement('p');
      one.style.cssText = p.style.cssText;
      one.translate = false;
      one.textContent = 'x';
      p.after(one);
      const heights = [one.offsetHeight, p.offsetHeight];
      one.remove();
      return heights;
    }, height);
    expect(after, height).toBe(before);
  }
});

test('rules of the page for any element leave respelled text alone', async ({ page }) => {
  await page.addStyleTag({ content: '* { color: green; font-size: 14px } #inline a { color: red; font-size: 30px } #inline a > * { display: block; margin: 9px; padding: 9px }' });
  const styles = await page.locator('#inline a cyren-w').first().evaluate((word) => {
    const { color, fontSize } = getComputedStyle(word, '::before');
    return [color, fontSize, getComputedStyle(word.parentElement!).display];
  });
  expect(styles).toEqual(['rgb(255, 0, 0)', '30px', 'inline']);
});

test('selection, innerText and textContent give the original', async ({ page }) => {
  const texts = await page.evaluate(() => {
    const p = document.querySelector<HTMLElement>('#en')!;
    getSelection()!.selectAllChildren(p);
    return [getSelection()!.toString(), p.innerText, p.textContent];
  });
  expect(texts).toEqual([ORIGINAL, ORIGINAL, ORIGINAL]);
  await expect(page.locator('#en cyren-w[data-selected]').first()).toBeAttached();
});

test('a tint shifts the colour of the page and leaves the text alone', async ({ page }) => {
  await page.addStyleTag({ content: '#en { color: rgb(0, 0, 0) } #inline a { color: rgb(0, 0, 238) }' });
  // Read through a canvas, as browsers write mixed colours in different ways.
  const color = (selector: string) => page.locator(`${selector} cyren-w`).first().evaluate((w) => {
    const pen = document.createElement('canvas').getContext('2d')!;
    pen.fillStyle = getComputedStyle(w, '::before').color;
    pen.fillRect(0, 0, 1, 1);
    return [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3) as [number, number, number];
  });
  expect(await color('#en')).toEqual([0, 0, 0]);
  await page.evaluate(() => window.chooseTint({ hue: 30, strength: 40 }));
  const [red, green, blue] = await color('#en');
  expect(red).toBeGreaterThan(Math.max(green, blue) + 30);
  // A link is still told apart from the text around it.
  const link = await color('#inline a');
  expect(link[2]).toBeGreaterThan(blue + 60);
  await expect(page.locator('#en')).toHaveText(ORIGINAL);
  await page.evaluate(() => window.chooseTint({ hue: 30, strength: 0 }));
  expect(await color('#en')).toEqual([0, 0, 0]);
});

test('a tint does not reveal transparent text', async ({ page }) => {
  await page.addStyleTag({ content: '#en { color: transparent }' });
  await page.evaluate(() => window.chooseTint({ hue: 30, strength: 50 }));
  const alpha = await page.locator('#en cyren-w').first().evaluate((w) => {
    const pen = document.createElement('canvas').getContext('2d')!;
    pen.fillStyle = getComputedStyle(w, '::before').color;
    pen.fillRect(0, 0, 1, 1);
    return pen.getImageData(0, 0, 1, 1).data[3];
  });
  expect(alpha).toBe(0);
});

test('the strongest tint keeps text readable that was readable before', async ({ page }) => {
  const lowest = await page.locator('#en cyren-w').first().evaluate((word, strength) => {
    const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
    const luminance = (color: string): number => {
      pen.fillStyle = color;
      pen.fillRect(0, 0, 1, 1);
      const [r, g, b] = [...pen.getImageData(0, 0, 1, 1).data].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    const text = document.querySelector<HTMLElement>('#en')!;
    // Contrasts from 4.5:1, the least that is recommended for text, to 21:1.
    const pairs = [['#000', '#fff'], ['#fff', '#000'], ['#767676', '#fff'], ['#00e', '#fff'], ['#fff', '#1a73e8'], ['#fff', '#c62828'], ['#8ab4f8', '#202124'],
      ['#202122', '#fff'], ['#000', '#f0c040']];
    const contrasts: number[] = [];
    for (const [color, background] of pairs) {
      text.style.color = color!;
      const back = luminance(background!);
      for (let hue = 0; hue < 360; hue += 15) {
        window.chooseTint({ hue, strength });
        const front = luminance(getComputedStyle(word, '::before').color);
        contrasts.push((Math.max(front, back) + 0.05) / (Math.min(front, back) + 0.05));
      }
    }
    return Math.min(...contrasts);
  }, STRONGEST_TINT);
  expect(lowest).toBeGreaterThanOrEqual(3);
});

test('a tint shows on dark text as clearly as on light text', async ({ page }) => {
  await page.evaluate(() => window.chooseTint({ hue: 30, strength: 35 }));
  // The distance between the strongest and the weakest channel, on the text colours of two well-known sites.
  const [light, dark] = await page.locator('#en cyren-w').first().evaluate((word) => ['#f0f6fc', '#202122'].map((color) => {
    document.querySelector<HTMLElement>('#en')!.style.color = color;
    const pen = document.createElement('canvas').getContext('2d')!;
    pen.fillStyle = getComputedStyle(word, '::before').color;
    pen.fillRect(0, 0, 1, 1);
    const channels = [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3);
    return Math.max(...channels) - Math.min(...channels);
  }));
  expect(light).toBeGreaterThan(25);
  expect(dark).toBeGreaterThanOrEqual(light!);
});

test('a tint of the suggested strength keeps dark text on coloured buttons readable', async ({ page }) => {
  const lowest = await page.locator('#en cyren-w').first().evaluate((word, strength) => {
    const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
    const luminance = (color: string): number => {
      pen.fillStyle = color;
      pen.fillRect(0, 0, 1, 1);
      const [r, g, b] = [...pen.getImageData(0, 0, 1, 1).data].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    const pairs = [['#0f1111', '#ffa41c'], ['#212529', '#ffc107'], ['#212529', '#0dcaf0'], ['#000', '#28a745'], ['#212529', '#adb5bd']];
    return Math.min(...pairs.flatMap(([color, background]) => {
      document.querySelector<HTMLElement>('#en')!.style.color = color!;
      return Array.from({ length: 24 }, (_, i) => {
        window.chooseTint({ hue: i * 15, strength });
        return (luminance(background!) + 0.05) / (luminance(getComputedStyle(word, '::before').color) + 0.05);
      });
    }));
  }, SUGGESTED_TINT);
  expect(lowest).toBeGreaterThan(3.5);
});

test('tinted text and tinted links stay apart', async ({ page }) => {
  const closest = await page.locator('#en cyren-w').first().evaluate((word) => {
    // The mix is computed in OKLab, where equal distances look about equally large.
    const shown = (color: string): number[] => {
      document.querySelector<HTMLElement>('#en')!.style.color = color;
      const { color: mixed } = getComputedStyle(word, '::before');
      if (!mixed.startsWith('oklab(')) throw new Error(mixed);
      return mixed.match(/-?[\d.]+(e-?\d+)?/g)!.slice(0, 3).map(Number);
    };
    return Math.min(...Array.from({ length: 36 }, (_, i) => {
      window.chooseTint({ hue: i * 10, strength: 35 });
      const link = shown('#3366cc');
      return Math.hypot(...shown('#202122').map((v, k) => v - link[k]!));
    }));
  });
  expect(closest).toBeGreaterThan(0.17);
});

test('a new tint does not respell the page again', async ({ page }) => {
  await page.locator('#en cyren-w').first().evaluate((w) => w.setAttribute('data-mark', ''));
  await page.evaluate(() => window.chooseTint({ hue: 200, strength: 30 }));
  await expect(page.locator('#en cyren-w[data-mark][data-tinted]')).toHaveCount(1);
  // Text that comes later has the colour too.
  await page.evaluate(() => { const p = document.createElement('p'); p.id = 'later'; p.lang = 'en'; p.textContent = 'This is a large garden with water.'; document.body.append(p); });
  await expect(page.locator('#later cyren-w[data-tinted]').first()).toBeAttached();
});

test('has the text of the page in place of what is selected while the browser collects a copy, and never shows it', async ({ page }) => {
  await expect(page.locator('#inline cyren-w').first()).toBeAttached();
  await page.evaluate(() => getSelection()!.selectAllChildren(document.querySelector('#en')!));
  await expect(page.locator('#en cyren-w[data-selected]').first()).toBeAttached();
  const seen = await page.evaluate(async () => {
    const [selected, other] = [document.querySelector('#en')!, document.querySelector('#inline cyren-o')!];
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
    const state = () => [selected.querySelectorAll('cyren-w[data-selected]').length, getComputedStyle(other).fontSize, getSelection()!.toString()];
    const before = state();
    const painted: ReturnType<typeof state>[] = [];
    document.dispatchEvent(new Event('copy'));
    const during = [selected.innerHTML, getComputedStyle(other).fontSize, getSelection()!.toString()];
    // Runs after the callbacks of the extension in the same frame, so just before it is painted.
    for (let i = 0; i < 4; i++) {
      await frame();
      painted.push(state());
    }
    return { before, during, painted };
  });
  expect(seen.before[0]).toBeGreaterThan(0);
  // The rest of the page stays as it is.
  expect(seen.during).toEqual([ORIGINAL, '0px', ORIGINAL]);
  expect(seen.painted).toEqual(Array(4).fill(seen.before));
});

// As the editor of Wikipedia does: it marks where the copy begins, and puts the text and the selection back in a timer.
for (const first of ['timer', 'frame']) {
  test(`the selection stays whole if the page puts it back after a copy, with the ${first} first`, async ({ page }) => {
    await expect(page.locator('#inline cyren-w').first()).toBeAttached();
    const seen = await page.evaluate(async (first) => {
      const selection = getSelection()!;
      const later = window.setTimeout.bind(window);
      if (first === 'frame') window.setTimeout = ((f: () => void, ms = 0) => later(f, ms + 60)) as typeof setTimeout;
      else window.requestAnimationFrame = ((f: FrameRequestCallback) => later(() => f(0), 60)) as unknown as typeof requestAnimationFrame;
      document.addEventListener('copy', () => {
        const range = selection.getRangeAt(0).cloneRange();
        const text = range.startContainer as Text;
        const marker = document.createElement('span');
        range.insertNode(marker);
        selection.setBaseAndExtent(range.startContainer, range.startOffset, range.endContainer, range.endOffset);
        window.setTimeout(() => {
          const rest = marker.nextSibling as Text;
          marker.remove();
          text.appendData(rest.data);
          rest.remove();
          selection.setBaseAndExtent(range.startContainer, range.startOffset, range.endContainer, range.endOffset);
        });
      }, { once: true });
      const texts = ['#en', '#inline'].map((id) => document.querySelector(id)!);
      const lastWord = [...texts[1]!.querySelectorAll('cyren-o')].at(-1)!.firstChild!;
      selection.setBaseAndExtent(texts[0]!.querySelector('cyren-o')!.firstChild!, 0, lastWord, 2);
      const wait = (ms: number) => new Promise((resolve) => later(resolve, ms));
      const state = () => [selection.toString(), texts.map((e) => e.querySelectorAll('cyren-w').length), document.querySelectorAll('cyren-w[data-selected]').length];
      await wait(200);
      const before = state();
      document.dispatchEvent(new Event('copy'));
      const during = texts.map((e) => e.querySelectorAll('cyren-w').length);
      await wait(400);
      return { before, during, after: state(), text: texts[0]!.textContent };
    }, first);
    expect(seen.during[0]).toBe(0);
    expect(seen.after).toEqual(seen.before);
    expect(seen.text).toBe(ORIGINAL);
  });
}

test('several places that are selected at once in Firefox are all marked and copied', async ({ page, browserName }) => {
  test.skip(browserName !== 'firefox', 'only Firefox can select several places');
  await expect(page.locator('#inline cyren-w').first()).toBeAttached();
  const seen = await page.evaluate(async () => {
    const selection = getSelection()!;
    selection.removeAllRanges();
    for (const id of ['#en', '#inline']) {
      const range = document.createRange();
      range.selectNodeContents(document.querySelector(id)!);
      selection.addRange(range);
    }
    const wait = () => new Promise((resolve) => setTimeout(resolve, 100));
    const state = () => [selection.rangeCount, selection.toString(), document.querySelectorAll('cyren-w[data-selected]').length];
    const own = () => ['#en', '#inline'].map((id) => document.querySelectorAll(`${id} cyren-w`).length);
    await wait();
    const [before, words] = [state(), own()];
    document.dispatchEvent(new Event('copy'));
    const during = [...state().slice(0, 2), ...own()];
    await wait();
    return { before, words, during, after: state() };
  });
  expect(seen.before).toEqual([2, expect.any(String), seen.words[0]! + seen.words[1]!]);
  expect(seen.during).toEqual([2, seen.before[1], 0, 0]);
  expect(seen.after).toEqual(seen.before);
});

test('shows the original word in a bubble on hover', async ({ page }) => {
  // Words let the pointer through to the page's element, which Playwright would wait on.
  await page.locator('#en cyren-w', { hasText: 'large' }).hover({ force: true });
  const tip = page.locator('cyren-tip .box');
  await expect(tip).toBeVisible();
  await expect(tip).toHaveText('large/lˈɑːɹdʒ/');
  await page.mouse.move(1, 1);
  await expect(tip).toBeHidden();
});

test('follows text the page adds, changes or removes', async ({ page }) => {
  const live = page.locator('#live');
  await page.evaluate(() => {
    const text = document.createTextNode('This is a new line of text for you.');
    document.querySelector('#live')!.append(text, document.createElement('hr'));
    Object.assign(window, { text });
  });
  await expect(live.locator('cyren-w').first()).toBeAttached();

  // Frameworks keep a reference to their text node and write to it later.
  await page.evaluate(() => { (window as unknown as { text: Text }).text.data = 'And now it is a big dog.'; });
  await expect(live.locator('cyren-w', { hasText: 'dog' })).toBeAttached();
  expect(await live.evaluate((e) => e.textContent)).toBe('And now it is a big dog.');

  await page.evaluate(() => (window as unknown as { text: Text }).text.remove());
  await expect(live).toHaveText('');
});

test('stopping restores the page exactly', async ({ page }) => {
  const original = await page.evaluate((html) => new DOMParser().parseFromString(html, 'text/html').querySelector('#inline')!.innerHTML, FIXTURE);
  await page.evaluate(() => window.respeller.stop());
  expect(await page.locator('#inline').innerHTML()).toBe(original);
  expect(await page.locator('#en').innerHTML()).toBe(ORIGINAL);
});

const PARTS = `
<h2>We like the lake</h2>
<nav><a href="#x">This is a big menu</a></nav>
<p>This is a <a href="#x">simple link</a> in the text.</p>
<button>This is a big test</button>
<label>This is the good name <input></label>
<table><tr><td>This is a big line</td></tr></table>
<pre>This is a big code comment</pre>
<div role="textbox">This is a big field</div>`;

test('kinds of elements can be left out', async ({ page }) => {
  const kinds = { headings: 'h2', menus: 'nav', links: 'p a', buttons: 'button', labels: 'label', tables: 'table', code: 'pre' } as const;
  await page.locator('#live').evaluate((e, html) => { e.innerHTML = html; }, PARTS);
  // New text first has to stay unchanged for a moment, also when the settings change.
  await expect(page.locator('#live p cyren-w').first()).toBeAttached();
  const count = (selector: string) => page.locator(`#live ${selector} cyren-w`).count();
  for (const [part, selector] of Object.entries(kinds)) {
    const others = Object.values(kinds).filter((s) => s !== selector && !(part === 'links' && s === 'nav'));
    await page.evaluate((name) => window.chooseParts({ code: true, [name]: false }), part);
    expect(await count(selector), part).toBe(0);
    for (const other of others) expect(await count(other), `${other} without ${part}`).toBeGreaterThan(0);
    // The text around a link is still judged and shown as one sentence.
    expect(await respelled(page, '#live p')).toContain('text');
    expect(await count('[role="textbox"]')).toBe(0);
  }
});

test('teasers and headings that are links do not count as links', async ({ page }) => {
  await page.locator('#live').evaluate((e) => {
    e.innerHTML = `<div id="teaser"><a href="#x"><h3>We like the lake</h3><p>This is a big line.</p></a></div>
      <h2><a href="#x">This is a good name</a></h2><p id="text">This is a <a href="#x">simple link</a> in the text.</p>`;
  });
  await expect(page.locator('#text a cyren-w').first()).toBeAttached();
  const count = (selector: string) => page.locator(`#live ${selector} cyren-w`).count();
  await page.evaluate(() => window.chooseParts({ links: false }));
  await expect(page.locator('#text a cyren-w')).toHaveCount(0);
  for (const selector of ['#teaser h3', '#teaser p', 'h2 a', '#text']) expect(await count(selector), selector).toBeGreaterThan(0);
  await page.evaluate(() => window.chooseParts({ links: false, headings: false }));
  await expect(page.locator('#live :is(h2, h3) cyren-w')).toHaveCount(0);
  expect(await count('#teaser p')).toBeGreaterThan(0);
});

test('text that comes to a left out element later', async ({ page }) => {
  await page.evaluate(() => window.chooseParts({ headings: false }));
  await page.locator('#live').evaluate((e) => {
    e.innerHTML = '<h2><span></span></h2><p>We like the lake.</p>';
  });
  await expect(page.locator('#live p cyren-w').first()).toBeAttached();
  await page.locator('#live').evaluate((e) => {
    e.querySelector('span')!.textContent = 'This is a big line.';
    e.querySelector('h2')!.append(e.querySelector('p')!.firstChild!);
  });
  await page.waitForTimeout(600);
  expect(await respelled(page, '#live')).toEqual([]);
  await expect(page.locator('#live h2')).toHaveText('This is a big line.We like the lake.');
});

test('the selected text can be read as it is shown', async ({ page }) => {
  const [text, selected, kept] = await page.evaluate(() => {
    document.body.insertAdjacentHTML('afterbegin', '<p id="other" translate="no">One line.</p>');
    const [first, last] = [document.querySelector('#other')!.firstChild!, document.querySelector('#en cyren-w cyren-o')!.firstChild!];
    // From the middle of a word to the middle of a respelled one.
    getSelection()!.setBaseAndExtent(first, 4, last, 2);
    const before = getSelection()!.toString();
    return [window.respeller.selectedText(), before, getSelection()!.toString()];
  });
  const [word] = await shown(page, '#en');
  expect(selected).toMatch(/^line\.\s+The la$/);
  // Between lines there is what the browser puts there.
  expect(text).toBe(selected!.replace(/la$/, word!));
  expect(kept).toBe(selected);
  await expect(page.locator('#en')).toHaveText(ORIGINAL);
});

test('text that is selected backwards stays so when it is read', async ({ page }) => {
  const backwards = await page.evaluate(() => {
    const p = document.querySelector('#en')!;
    getSelection()!.setBaseAndExtent(p, p.childNodes.length, p, 0);
    window.respeller.selectedText();
    const { anchorNode, focusNode } = getSelection()!;
    return Boolean(anchorNode!.compareDocumentPosition(focusNode!) & Node.DOCUMENT_POSITION_PRECEDING);
  });
  expect(backwards).toBe(true);
});

test('selected text far from the view is respelled before it is read', async ({ page }) => {
  const [before, text, untouched, kept] = await page.evaluate(async () => {
    const line = '<p>The large model can speak good English, and most people like it.</p>';
    document.body.insertAdjacentHTML('beforeend', `<div id="long">${line.repeat(400)}</div><div id="after">${line}</div>`);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    getSelection()!.selectAllChildren(document.querySelector('#long')!);
    const selected = getSelection()!.toString();
    const before = window.respeller.selectedText();
    await window.respeller.respellSelected();
    return [before, window.respeller.selectedText(), document.querySelectorAll('#after cyren-w').length, getSelection()!.toString() === selected];
  });
  expect(before).toContain('large');
  expect(text).not.toContain('large');
  expect(text!.match(/лардж/g)).toHaveLength(400);
  expect(untouched).toBe(0);
  expect(kept).toBe(true);
});
