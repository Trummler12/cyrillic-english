import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { packFor } from '../../src/engine/packs/index.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';
import { type Dialect, LANGUAGES } from '../../src/shared/catalog.ts';

describe('Bashkir Cyrillic', () => {
  it.each<[string, string, string, Dialect?]>([
    ['ҫ for the th of "thing"', 'θ ˈɪ ŋ', 'ҫиң'],
    ['ҙ for the one of "this"', 'ð ˈɪ s', 'ҙис'],
    ['both in Greek', 'θ e ˈo ð o r o s', 'ҫеоҙорос', 'el-gr'],
    ['ҫ for the Spanish z', 'l ˈu θ', 'луҫ', 'es-es'],
    ['ә for the vowel of "hand", and һ', 'h ˈæ n d', 'һәнд'],
    ['ө for the vowel of "word"', 'w ˈɜː ɹ d', 'вөрд'],
    ['ө and ү for ö and ü', 'f ˈyː r ø', 'фүрө', 'fi-fi'],
    ['в for w at the start', 'w ˈɛ s t', 'вест'],
    ['also before another у', 'w ˈʊ d', 'вуд'],
    ['у elsewhere', 't ˈaʊ n', 'таун'],
    ['ы for the Turkish ı', 'b a l ˈɯ', 'балы', 'tr-tr'],
    ['э at the start', 'ˈɛ n d', 'энд'],
    ['ия at the end', 'ˈɪ n d i ə/a', 'индия'],
    ['ия for the diphthong of "here" as well', 'h ˈɪə', 'һия', 'en-gb'],
    ['н for a ŋ after a consonant', 'k ˈa p l ŋ k a', 'каплнка', 'sk-sk'],
    ['и for a weak vowel after a soft consonant', 'k u ɲ ɨ s ˈi d u', 'кунисиду', 'pt-pt'],
    ['я after a soft consonant', 'i j ˈu nʲ a', 'июня', 'ru-ru'],
    ['no ь for soft consonants of Slavic languages', 'ɲ ˈɛ ɡ ɔ v', 'негов', 'hr-hr'],
    ['и for a j after ц', 'v e n ˈɛ ts j a', 'венеция', 'it-it'],
    ['ьё for a j and an ö', 'b j ˈøː r n', 'бьёрн', 'nb-no'],
    ['ь before a j', 'm ˈɪ l j ə n', 'мильян'],
  ])('%s: %s', (_rule, ipa, expected, dialect) => expect(createTransliterator(packFor('cyrillic-bashkir', dialect ?? 'en-us'))(ipa)?.text).toBe(expected));

  it.each(Object.values(LANGUAGES).flat())('follows the rules of spelling in %s', (dialect) => {
    const spell = createTransliterator(packFor('cyrillic-bashkir', dialect));
    const words = readFileSync(`public/sample/${dialect}.tsv`, 'utf8').trim().split('\n').map((line) => spell(line.split('\t')[1]!)?.text ?? '');
    // ң at the start, э after a consonant, a vowel after й that has a letter with a j (but у can be a w there), ь before a letter without one, and у twice.
    expect(words.filter((text) => /^ң|[бвгғдҙжзйклмнңпрсҫтфхһцчшь]э|й[ао]|ь[аиуыэәөү]|уу/.test(text))).toEqual([]);
  }, 60_000);
});
