import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { packFor } from '../../src/engine/packs/index.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';
import { type Dialect, LANGUAGES } from '../../src/shared/catalog.ts';

const spell = (ipa: string, dialect: Dialect = 'en-us') => createTransliterator(packFor('cyrillic-belarusian', dialect))(ipa)?.text;

describe('Belarusian Cyrillic', () => {
  it.each<[string, string, string, Dialect?]>([
    ['і for i', 'l ˈiː v', 'ліў'],
    ['but ы after consonants that are never soft', 's t ɹ ˈiː t', 'стрыт'],
    ['э after the same ones', 't ˈɛ s t', 'тэст'],
    ['е after others', 'b ˈɛ s t', 'бест'],
    ['э for the vowel of "Sam"', 's ˈæ m', 'сэм'],
    ['ў for w after a vowel', 't ˈaʊ n', 'таўн'],
    ['ў for v at the end', 'l ˈʌ v', 'лаў'],
    ['but у and в before a vowel', 'ˈoʊ v ə/e ɹ', 'оувер'],
    ['у for w at the start', 'w ˈɛ s t', 'уэст'],
    ['but в before another у', 'w ˈʊ d', 'вуд'],
    ['а for an o without the stress', 'b ˈɔ s t ə/o n', 'бостан'],
    ['ы and я after it for a schwa', 'm ə/a ɹ ˈiː ə/a', 'марыя'],
    ['ь where the consonant can be soft', 'm ˈɪ l j ə n', 'мільян'],
    ['an apostrophe where it is not', 'm j ˈuː z ɪ k', 'м’юзік'],
    ['х for h, as in names', 'h ˈæ n d', 'хэнд'],
    ['but г in German', 'h ˈa m b ʊ ʁ k', 'гамбурк', 'de-de'],
    ['a soft t as ц', 'p ˈu tʲ i n', 'пуцін', 'ru-ru'],
    ['a soft d as дз', 'dʲ ˈɛ nʲ', 'дзень', 'ru-ru'],
    ['ь only after the last of two soft ones', 'm a ˈɕ tɕ', 'масць', 'pl-pl'],
    ['р that is never soft', 'rʲ ˈɛ tʂ k a', 'рэчка', 'ru-ru'],
    ['ў for a v that is spoken as an f', 'ɡ a d ˈo f', 'гадоў', 'ru-ru'],
    ['but ф before l, m, n and r', 'ˈa f rʲ i k a', 'афрыка', 'ru-ru'],
    ['no ь for soft consonants of Slavic languages', 's t r ˈɔ ɲ ɛ', 'строне', 'pl-pl'],
    ['but one in others', 'e s p ˈa ɲ a', 'эспанья', 'es-es'],
    ['ы instead of an apostrophe after ц', 'v e n ˈɛ ts j a', 'венецыя', 'it-it'],
    ['ц that is never soft', 'v ˈu l ɪ tsʲ a', 'вуліца', 'uk-ua'],
    ['і with a j after a vowel', 'u k r a j ˈi n a', 'украіна', 'uk-ua'],
  ])('%s: %s', (_rule, ipa, expected, dialect) => expect(spell(ipa, dialect)).toBe(expected));

  it.each(Object.values(LANGUAGES).flat())('follows the rules of spelling in %s', (dialect) => {
    const respell = createTransliterator(packFor('cyrillic-belarusian', dialect));
    const words = readFileSync(`public/sample/${dialect}.tsv`, 'utf8').trim().split('\n').map((line) => respell(line.split('\t')[1]!)?.text ?? '');
    // Hard consonants before letters that would soften them, ь after those that never take it, ў at the start or before a vowel,
    // an apostrophe without a j or after ц, and a j written twice.
    expect(words.filter((text) => /[рштжч][еёіюя]|(?<!д)ж[еёіюя]|д[еёіюя]|[бпвмгкхфтдржчшў]ь|(?:^|[^аоуэыіеёюя])ў|ў[аоуэыіеёюя]|’(?![еёюя])|й[аоуэ]|ц’/.test(text))).toEqual([]);
  }, 60_000);
});
