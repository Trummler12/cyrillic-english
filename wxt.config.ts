import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { defineConfig } from 'wxt';

/** Compressed, the dictionaries take a fifth of the space, which counts once the extension is installed. */
function compressed(source: string, name: string): string {
  const target = resolve('node_modules/.cache/cyrillic-english/dict', name);
  // In development this runs again on every change of the code, and packing all of them takes seconds.
  if ((statSync(target, { throwIfNoEntry: false })?.mtimeMs ?? 0) > statSync(source).mtimeMs) return target;
  mkdirSync(resolve(target, '..'), { recursive: true });
  writeFileSync(target, gzipSync(readFileSync(source), { level: 9 }));
  return target;
}

export default defineConfig({
  manifestVersion: 3,
  imports: false,
  // The sources go to Mozilla, and private notes have no place there.
  zip: { excludeSources: ['_untracked/**'] },
  hooks: {
    // The licence asks to come along with every copy.
    'build:publicAssets': (_, files) => {
      files.push({ absoluteSrc: resolve('LICENSE'), relativeDest: 'LICENSE.txt' });
      for (const file of files) {
        if (!('absoluteSrc' in file) || !/^dict[\\/].*\.tsv$/.test(file.relativeDest)) continue;
        file.relativeDest += '.gz';
        file.absoluteSrc = compressed(file.absoluteSrc, file.relativeDest.slice('dict/'.length));
      }
    },
  },
  manifest: ({ browser }) => ({
    name: 'Cyrillic English',
    description: '__MSG_extDescription__',
    default_locale: 'en',
    permissions: ['storage', 'contextMenus'],
    ...(browser === 'firefox'
      ? {
          browser_specific_settings: {
            gecko: {
              id: 'cyrillic-english@trummler12.github.io',
              // The first version that knows data_collection_permissions.
              strict_min_version: '140.0',
              data_collection_permissions: { required: ['none'] },
            },
          },
        }
      : { minimum_chrome_version: '120' }),
  }),
});
