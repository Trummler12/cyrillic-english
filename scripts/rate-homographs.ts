// Rates src/lang/homographs.ts on labelled sentences: `npm run rate:homographs`, or with words to
// list their sentences that come out wrong. Tune on "train" only; "eval" then tells how good the rules are.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parseDictionary, lookUp } from '../src/lang/dictionary.ts';
import { isHomograph, pickPronunciation } from '../src/lang/en/homographs.ts';
import { RULES } from '../src/lang/rules.ts';
import { findWords } from '../src/lang/words.ts';

const DATA = 'https://codeload.github.com/google-research-datasets/WikipediaHomographData/tar.gz/8f008f021e88f8b71118a27ae655f1f3121162bc';

/** The files of a tar archive by their path without the top folder. */
function untar(archive: Buffer): Map<string, string> {
  const files = new Map<string, string>();
  for (let at = 0; at + 512 <= archive.length && archive[at] !== 0; ) {
    const field = (from: number, to: number): string => archive.toString('utf8', at + from, at + to).split('\0')[0]!;
    const size = parseInt(field(124, 136), 8);
    files.set(field(0, 100).replace(/^[^/]+\//, ''), archive.toString('utf8', at + 512, at + 512 + size));
    at += 512 + Math.ceil(size / 512) * 512;
  }
  return files;
}

const rowsOf = (tsv: string): string[][] => tsv.trim().split(/\r?\n/).slice(1)
  .map((line) => line.split('\t').map((cell) => cell.replace(/^"|"$/g, '').replaceAll('""', '"')));

/** Brings both notations of a pronunciation close enough together to see which of two readings is meant. */
function simplified(ipa: string): string {
  // The data is American, so British vowels are taken for theirs.
  const plain = ipa.replace(/[ˌː\d ]/g, '').replaceAll('əʊ', 'oʊ').replaceAll('ɒ', 'ɑ').replaceAll('ɚ', 'əɹ').replaceAll('ʧ', 'tʃ').replaceAll('ʤ', 'dʒ').replaceAll('ˈ', "'").replaceAll('ɪ', 'ə');
  // The data has the stress before the syllable, the dictionaries before the vowel.
  return plain.replace(/'([^aeiouæɑɒɔəɛɪʊʌɜ]*)/, "$1'");
}

function editDistance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length]!;
}

const files = untar(gunzipSync(Buffer.from(await (await fetch(DATA)).arrayBuffer())));
const labels = new Map<string, { id: string; ipa: string }[]>();
for (const [word, id, , ipa] of rowsOf(files.get('data/wordids.tsv')!)) {
  labels.set(word!, [...(labels.get(word!) ?? []), { id: id!, ipa: simplified(ipa!) }]);
}
const labelOf = (word: string, ipa: string): string =>
  labels.get(word)!.map(({ id, ipa: other }) => ({ id, far: editDistance(simplified(ipa), other) })).sort((a, b) => a.far - b.far)[0]!.id;

const listed = new Set(process.argv.slice(2));
for (const part of ['train', 'eval']) {
  for (const dialect of ['en-us', 'en-gb']) {
    const dict = parseDictionary(readFileSync(new URL(`../public/dict/${dialect}.tsv`, import.meta.url), 'utf8'));
    const total = { right: 0, wrong: 0, left: 0 };
    const worst: { word: string; wrong: number; left: number; of: number }[] = [];
    for (const [path, tsv] of files) {
      if (!path.startsWith(`data/${part}/`) || !path.endsWith('.tsv')) continue;
      const rows = rowsOf(tsv);
      const word = rows[0]![0]!;
      const variants = lookUp(dict, word, RULES.en);
      const count = { word, wrong: 0, left: 0, of: rows.length };
      for (const [, label, sentence, start] of rows) {
        const words = findWords(sentence!, RULES.en.letters);
        // The data counts in bytes.
        const from = Buffer.from(sentence!).toString('utf8', 0, Number(start)).length;
        const at = words.findIndex((other) => other.start === from && other.key === word);
        const ipa = variants && at >= 0 ? pickPronunciation(word, variants, { sentence: sentence!, words, at }) : null;
        if (ipa === null) count.left++;
        else if (labelOf(word, ipa) !== label) {
          count.wrong++;
          // Only the first part: whoever tunes the rules must not look at the other one.
          if (part === 'train' && dialect === 'en-us' && listed.has(word)) console.log(`${label}: ${sentence}`);
        }
      }
      total.wrong += count.wrong;
      total.left += count.left;
      total.right += count.of - count.wrong - count.left;
      worst.push(count);
    }
    const all = total.right + total.wrong + total.left;
    const percent = (n: number): string => `${((100 * n) / all).toFixed(1)} %`;
    console.log(`${part} ${dialect}: ${percent(total.right)} right, ${percent(total.wrong)} wrong, ${percent(total.left)} left in Latin letters (${all} sentences)`);
    if (part === 'train') {
      console.log(`  most often wrong: ${worst.sort((a, b) => b.wrong / b.of - a.wrong / a.of).slice(0, 12)
        .map(({ word, wrong, of }) => `${word}${isHomograph(word) ? '' : ' (no rule)'} ${Math.round((100 * wrong) / of)} %`).join(', ')}`);
    }
  }
}
