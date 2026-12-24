/**
 * Pages that are left alone, one string each:
 * - `example.com` is a site with everything below it, including its subdomains
 * - `example.com/path` is a page, whatever its query
 * - `example.com/path?query` is a page with exactly that query
 *
 * "www." and "#fragment" never matter.
 */
export type Exclusion = string;

export type Reach = 'site' | 'page';

const hostOf = (url: URL): string => url.hostname.replace(/^www\.(?=.+\..)/, '').replace(/\.$/, '');

export const siteOf = (url: URL): Exclusion => hostOf(url);
export const pageOf = (url: URL): Exclusion => hostOf(url) + url.pathname + url.search;

export const reachOf = (entry: Exclusion): Reach => (entry.includes('/') ? 'page' : 'site');

/** Reads what someone typed or pasted, with or without "https://". */
export function parseAddress(input: string): URL | null {
  const text = input.trim();
  if (text === '' || /\s/.test(text)) return null;
  const hasScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(text);
  let url: URL;
  try {
    url = new URL(hasScheme ? text : `https://${text}`);
  } catch {
    return null;
  }
  const isWeb = url.protocol === 'https:' || url.protocol === 'http:';
  // "user@example.com" is no page, and "3.14" would be read as 3.0.0.14.
  if (url.username !== '' || (/^[\d.]+$/.test(url.hostname) && !text.includes(url.hostname))) return null;
  // A single word is far more likely a typo than a host in the local network.
  const isHost = /[^.]\.[^.]/.test(url.hostname) || url.hostname === 'localhost' || url.hostname.startsWith('[');
  return isWeb && isHost ? url : null;
}

/** Whether an address names more than the site itself. */
export const hasPage = (url: URL): boolean => url.pathname !== '/' || url.search !== '';

/** Servers hardly ever tell "/path" and "/path/" apart. */
const withoutSlash = (entry: Exclusion): string => entry.replace(/^([^?]*)\/(?=\?|$)/, '$1');

export function covers(entry: Exclusion, url: URL): boolean {
  if (reachOf(entry) === 'site') {
    const host = hostOf(url);
    return host === entry || host.endsWith(`.${entry}`);
  }
  return withoutSlash(entry) === withoutSlash(entry.includes('?') ? pageOf(url) : hostOf(url) + url.pathname);
}

/** The entry that leaves a page out; one for the site comes before one for the page. */
export function exclusionOf(entries: readonly Exclusion[], url: URL): Exclusion | null {
  const found = entries.filter((entry) => covers(entry, url));
  return found.find((entry) => reachOf(entry) === 'site') ?? found[0] ?? null;
}

/** Replaces whatever decides about a page; without a reach it is respelled again. */
export function withExclusion(entries: readonly Exclusion[], url: URL, reach: Reach | null): Exclusion[] {
  const others = entries.filter((entry) => !covers(entry, url));
  if (!reach) return others;
  return [...others, reach === 'site' ? siteOf(url) : pageOf(url)];
}
