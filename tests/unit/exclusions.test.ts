import { describe, expect, it } from 'vitest';
import { covers, exclusionOf, hasPage, pageOf, parseAddress, siteOf, withExclusion } from '../../src/shared/exclusions.ts';

const url = (text: string) => new URL(text);

describe('addresses', () => {
  it.each([
    ['example.com', 'example.com', false],
    ['  https://www.Example.com/  ', 'example.com', false],
    ['http://example.com:8080/a', 'example.com', true],
    ['example.com?x=1', 'example.com', true],
    ['localhost:3000', 'localhost', false],
    ['www.com', 'www.com', false],
    ['192.168.0.1/a', '192.168.0.1', true],
  ])('reads %s', (input, site, page) => {
    const address = parseAddress(input)!;
    expect(siteOf(address)).toBe(site);
    expect(hasPage(address)).toBe(page);
  });

  it.each(['', ' ', 'example', 'two words', 'exa mple.com', 'https://', 'ftp://example.com', 'chrome://extensions', 'javascript:alert(1)', '.com', 'a..', '3.14', 'user@example.com'])(
    'refuses "%s"',
    (input) => expect(parseAddress(input)).toBeNull(),
  );
});

describe('exclusions', () => {
  it.each([
    ['example.com', 'https://example.com/', true],
    ['example.com', 'http://www.example.com/a?b#c', true],
    ['example.com', 'https://docs.example.com/a', true],
    ['example.com', 'https://notexample.com/', false],
    ['docs.example.com', 'https://example.com/', false],
    ['example.com/', 'https://example.com/#top', true],
    ['example.com/', 'https://example.com/a', false],
    ['example.com/a', 'https://www.example.com/a?b=1', true],
    ['example.com/a', 'https://example.com/a/b', false],
    ['example.com/a', 'https://docs.example.com/a', false],
    ['example.com/a?b=1', 'https://example.com/a?b=1#c', true],
    ['example.com/a?b=1', 'https://example.com/a?b=2', false],
    ['example.com/a', 'https://example.com/a/', true],
    ['example.com/a/', 'https://example.com/a?b=1', true],
    ['example.com/a/?b=1', 'https://example.com/a?b=1', true],
    ['example.com/a?b=1/', 'https://example.com/a?b=1', false],
  ])('%s and %s: %s', (entry, page, expected) => expect(covers(entry, url(page))).toBe(expected));

  it('names the entry that decides', () => {
    const page = url('https://docs.example.com/a');
    expect(exclusionOf(['docs.example.com/a', 'example.com'], page)).toBe('example.com');
    // Whichever was added first, the entry for the whole site decides.
    expect(exclusionOf(['docs.example.com', 'example.com'], page)).toBe('example.com');
    expect(exclusionOf(['example.com', 'docs.example.com'], page)).toBe('example.com');
    expect(exclusionOf(['other.com'], page)).toBeNull();
  });

  it('changes the choice for a page', () => {
    const page = url('https://www.example.com/a?b=1');
    const both = ['other.com', 'example.com', 'example.com/a'];
    expect(withExclusion(both, page, null)).toEqual(['other.com']);
    expect(withExclusion(both, page, 'page')).toEqual(['other.com', 'example.com/a?b=1']);
    expect(withExclusion([], page, 'site')).toEqual(['example.com']);
    expect(covers(pageOf(page), page)).toBe(true);
  });
});
