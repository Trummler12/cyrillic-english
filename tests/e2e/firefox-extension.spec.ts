// Runs the built extension in Firefox; needs `npm run build:firefox` first. Playwright cannot load
// extensions there, so this talks to its Firefox directly by WebDriver BiDi.
import { type ChildProcess, spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, firefox, test } from '@playwright/test';

const SENTENCE = 'The large model can speak good English, and we like a big test.';
const PAGE = `<!doctype html><html lang="en"><body>
  <p id="page">${SENTENCE}</p>
  <my-card></my-card>
  <iframe id="address" src="/inner"></iframe>
  <iframe id="written" srcdoc="<p>${SENTENCE}</p>"></iframe>
  <script>document.querySelector('my-card').attachShadow({ mode: 'open' }).innerHTML = '<p>${SENTENCE}</p>';</script>
</body></html>`;

/** What the page shows for "large" in each place, and whether the original is hidden there. */
const SHOWN = `(() => {
  const look = (tree) => {
    const word = [...(tree?.querySelectorAll('cyren-w') ?? [])].find((w) => w.textContent === 'large');
    return word ? [word.dataset.cyren, getComputedStyle(word.firstChild).fontSize].join(' ') : 'none';
  };
  const frame = (id) => document.getElementById(id).contentDocument;
  return [document, document.querySelector('my-card').shadowRoot, frame('address'), frame('written')].map(look).join(', ');
})()`;

type Answer = { id?: number; result?: any; error?: string; message?: string };

/** A connection that sends commands and waits for their answers. */
async function connect(address: string): Promise<(method: string, params?: object) => Promise<any>> {
  const socket = new WebSocket(address);
  const waiting = new Map<number, (answer: Answer) => void>();
  let last = 0;
  socket.addEventListener('message', ({ data }) => {
    const answer: Answer = JSON.parse(String(data));
    if (answer.id !== undefined) waiting.get(answer.id)?.(answer);
  });
  await new Promise<void>((done, fail) => {
    socket.addEventListener('open', () => done(), { once: true });
    socket.addEventListener('error', () => fail(new Error(`No connection to ${address}`)), { once: true });
  });
  return (method, params = {}) => new Promise((done, fail) => {
    const id = ++last;
    waiting.set(id, ({ result, error, message }) => (error ? fail(new Error(`${method}: ${error}, ${message}`)) : done(result)));
    socket.send(JSON.stringify({ id, method, params }));
  });
}

/** Firefox prints the address once it listens. */
const listening = (browser: ChildProcess): Promise<string> => new Promise((done, fail) => {
  let output = '';
  browser.stderr!.on('data', (chunk) => {
    output += chunk;
    const address = /WebDriver BiDi listening on (ws:\/\/\S+)/.exec(output)?.[1];
    if (address) done(address);
  });
  browser.once('exit', (code) => fail(new Error(`Firefox ended with ${code}: ${output}`)));
});

let server: Server;
let browser: ChildProcess;
let profile: string;

test.beforeEach(async () => {
  server = createServer((request, response) => {
    response.setHeader('content-type', 'text/html');
    response.end(request.url === '/inner' ? `<html lang="en"><p>${SENTENCE}</p></html>` : PAGE);
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  profile = await mkdtemp(join(tmpdir(), 'cyrillic-english-'));
  browser = spawn(firefox.executablePath(), ['--headless', '--no-remote', '--remote-debugging-port', '0', '--remote-allow-system-access', '--profile', profile], {
    // For the test that opens a menu of the browser itself.
    env: { ...process.env, MOZ_REMOTE_ALLOW_SYSTEM_ACCESS: '1' },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
});

test.afterEach(async () => {
  const ended = browser.exitCode === null ? new Promise((done) => browser.once('exit', done)) : undefined;
  browser.kill();
  await ended;
  server.close();
  // Windows can hold on to files for a moment after the end.
  await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
});

/** Installs the extension, and opens the page once it is there. */
async function openPage() {
  const send = await connect(`${await listening(browser)}/session`);
  await send('session.new', { capabilities: {} });
  // The tab that is open already, as this Firefox never answers a request for a new one.
  const { contexts: [{ context }] } = await send('browsingContext.getTree');
  await send('webExtension.install', { extensionData: { type: 'path', path: resolve('.output/firefox-mv3') } });
  const addresses = async (): Promise<string[]> => (await send('browsingContext.getTree')).contexts.map(({ url }: { url: string }) => url);
  // The introduction.
  await expect.poll(addresses, { timeout: 20_000 }).toContainEqual(expect.stringMatching(/^moz-extension:.*\/welcome\.html$/));
  await send('browsingContext.navigate', { context, url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/`, wait: 'complete' });
  const shown = async (): Promise<unknown> => (
    await send('script.evaluate', { expression: SHOWN, target: { context }, awaitPromise: false })).result?.value;
  await expect.poll(shown, { timeout: 20_000 }).toBe(Array(4).fill('лардж 0px').join(', '));
  /** Runs an expression in the page or, if asked to, in the window of the browser. */
  const run = async (expression: string, target = context): Promise<any> => {
    const { result, exceptionDetails } = await send('script.evaluate', { expression, target: { context: target }, awaitPromise: true });
    if (exceptionDetails) throw new Error(exceptionDetails.text);
    return result.value;
  };
  return { send, context, run };
}

test('the extension respells a page, a web component and frames in Firefox', async () => {
  test.setTimeout(60_000);
  await openPage();
});

/** Picks the entry of the extension from the open menu, and gives what is in the clipboard then. Without a window, Firefox has one of its own. */
const PICK = `(async () => {
  const wait = () => new Promise((next) => setTimeout(next, 100));
  const menu = document.getElementById('contentAreaContextMenu');
  while (menu.state !== 'open') await wait();
  menu.activateItem([...menu.querySelectorAll('menuitem')].find(({ label }) => label === 'Copy transcribed text'));
  let text = '';
  while (!text) {
    await wait();
    text = await navigator.clipboard.readText();
  }
  return text;
})()`;

test('the menu of Firefox copies the selected text as it is shown', async () => {
  test.setTimeout(60_000);
  const { send, context, run } = await openPage();
  const { contexts: [{ context: window }] } = await send('browsingContext.getTree', { 'moz:scope': 'chrome' });
  // The introduction is in front.
  await run("gBrowser.selectedTab = [...gBrowser.tabs].find((tab) => tab.linkedBrowser.currentURI.spec.startsWith('http://127')); 0", window);
  await expect.poll(() => run('document.visibilityState')).toBe('visible');
  const [x, y] = JSON.parse(await run(`(() => {
    const p = document.querySelector('#page');
    getSelection().selectAllChildren(p);
    const { left, top, height } = p.getBoundingClientRect();
    return JSON.stringify([Math.round(left + 40), Math.round(top + height / 2)]);
  })()`));
  const shown = await run("[...document.querySelectorAll('#page cyren-w')].map((word) => word.dataset.cyren).join(' ')");
  await send('input.performActions', { context, actions: [{ type: 'pointer', id: 'mouse', actions: [
    { type: 'pointerMove', x, y }, { type: 'pointerDown', button: 2 }, { type: 'pointerUp', button: 2 },
  ] }] });
  const copied: string = await run(PICK, window);
  expect(copied).toMatch(/^The лардж .*\.$/);
  // Words that stay as they are stand in between.
  expect(copied.match(/\p{Script=Cyrillic}+/gu)!.join(' ')).toBe(shown);
});
