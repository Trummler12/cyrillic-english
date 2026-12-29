import { describe, expect, it } from 'vitest';
import { readBackup, type Stored, writeBackup } from '../../src/shared/backup.ts';

const read = (settings: unknown): Stored | null => readBackup(JSON.stringify({ app: 'cyrillic-english', format: 1, settings }));

describe('backup', () => {
  it('gives back what was written', () => {
    const settings: Stored = {
      enabled: false, showIpa: false, languages: [{ id: 'en', variant: 'en-gb', on: true }],
      scripts: [{ id: 'lao', variant: 'lao-standard', on: false, tint: { hue: 200, strength: 35 }, rare: 0 }, { id: 'greek', variant: 'greek-modern', on: true }],
      matches: { 'en-gb/lao-standard': 82 }, pairs: { 'en/greek': false }, excluded: ['example.com', 'example.org/', 'example.org/a?b=1'],
    };
    expect(readBackup(writeBackup(settings))).toEqual(settings);
  });

  it('leaves out what was never chosen', () => expect(readBackup(writeBackup({}))).toEqual({}));

  it.each(['', 'text', '[]', 'null', '{}', '{"app":"other","format":1,"settings":{}}', '{"app":"cyrillic-english","format":2,"settings":{}}', '{"app":"cyrillic-english","format":1}'])(
    'refuses %j', (text) => expect(readBackup(text)).toBeNull());

  it('reads a file that an editor gave a byte order mark', () => expect(readBackup(`\uFEFF${writeBackup({ enabled: false })}`)).toEqual({ enabled: false }));

  it('takes only what fits', () => {
    expect(read({
      enabled: 'yes', showIpa: true, unknown: 1, languages: 'en',
      scripts: [null, { id: 'thai' }, { id: 'lao', variant: 'lao-standard', on: true, tint: { hue: 'red' }, rare: 7 }, { id: 'lao', variant: 'lao-standard', on: false }],
      matches: { 'en-us/lao-standard': 500, 'en-gb/lao-standard': 80 }, pairs: { 'en/lao': 'no', 'de/lao': false },
      parts: { links: false, headings: 1, other: true }, excluded: ['example.com', 3, 'not an address', 'javascript:alert(1)', 'https://www.example.org'],
    })).toEqual({
      showIpa: true, scripts: [{ id: 'lao', variant: 'lao-standard', on: true }], matches: { 'en-gb/lao-standard': 80 },
      pairs: { 'de/lao': false }, parts: { links: false }, excluded: ['example.com', 'example.org'],
    });
  });

  it('keeps scripts of a later version', () => {
    const scripts = [{ id: 'runic', variant: 'runic-elder', on: true }];
    expect(read({ scripts })).toEqual({ scripts });
  });
});
