import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { packFor } from '../../src/engine/packs/index.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';
import { type Dialect, LANGUAGES } from '../../src/shared/catalog.ts';

describe('Tajik Cyrillic', () => {
  it.each<[string, string, string, Dialect?]>([
    ['ҷ for the j of "jazz"', 'dʒ ˈæ z', 'ҷез'],
    ['ҳ for h', 'h ˈaʊ s', 'ҳаус'],
    ['but х where the source has it', 'x ˈuː n t o', 'хунто', 'es-es'],
    ['ӯ for ö', 'k ˈœ n ɘ n', 'кӯнен', 'de-de'],
    ['ӣ for a stressed i at the end', 's ˈiː', 'сӣ'],
    ['but и without the stress', 's ˈɪ t i', 'сити'],
    ['э at the start', 'ˈɛ n d', 'энд'],
    ['е after a consonant', 'b ˈɛ s t', 'бест'],
    ['no ц, but с at the start', 'ts ˈaɪ t', 'сайт', 'de-de'],
    ['с after a consonant', 'f ˈu ŋ k ts j a', 'функся', 'pl-pl'],
    ['тс after a vowel', 'n a ts j o n ˈa l e', 'натсёнале', 'it-it'],
    ['but only one for a long one', 'r a ɡ ˈa tsː a', 'рагатса', 'it-it'],
    ['ё for a j and an ö', 'b j ˈøː r n', 'бёрн', 'nb-no'],
    ['no ы', 'j ɯ l m ˈa z', 'йилмаз', 'tr-tr'],
    ['no ь', 'k ə m p j ˈuː t ə/e ɹ', 'кампютер'],
    ['but йе after a consonant', 'p j ˈɛ s', 'пйес', 'fr-fr'],
    ['ғ for a soft g', 'l ˈo ɣ o', 'лоғо', 'el-gr'],
    ['в before another у', 'w ˈʊ d', 'вуд'],
  ])('%s: %s', (_rule, ipa, expected, dialect) => expect(createTransliterator(packFor('cyrillic-tajik', dialect ?? 'en-us'))(ipa)?.text).toBe(expected));

  it.each(Object.values(LANGUAGES).flat())('follows the rules of spelling in %s', (dialect) => {
    const spell = createTransliterator(packFor('cyrillic-tajik', dialect));
    const words = readFileSync(`public/sample/${dialect}.tsv`, 'utf8').trim().split('\n').map((line) => spell(line.split('\t')[1]!)?.text ?? '');
    // Letters that are none of its own, ӣ before the end, э after a consonant, and a j written twice.
    expect(words.filter((text) => /[цщыьъ]|ӣ.|[бвгғдҷжзйклмнпрстфхҳчш]э|й[аоу]/.test(text))).toEqual([]);
  }, 60_000);
});
