import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { packFor } from '../../src/engine/packs/index.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';
import { type Dialect, LANGUAGES } from '../../src/shared/catalog.ts';

describe('Uzbek Cyrillic', () => {
  it.each<[string, string, string, Dialect?]>([
    ['ж for the j of "jazz"', 'dʒ ˈæ z', 'жаз'],
    ['also for the one of "journal"', 'ʒ u ʁ n ˈa l', 'журнал', 'fr-fr'],
    ['ў for an o', 'ˈo dʒ a k', 'ўжак', 'tr-tr'],
    ['о for the open one of Hungarian', 'ˈɒ m i', 'оми', 'hu-hu'],
    ['а for a long a', 'k ˈɑː k ɑ', 'кака', 'fi-fi'],
    ['ҳ for h', 'h ˈæ n d', 'ҳанд'],
    ['нг for ng', 's ˈɪ ŋ', 'синг'],
    ['в for w', 'w ˈɛ s t', 'вест'],
    ['и for the Turkish ı', 'b a l ˈɯ', 'бали', 'tr-tr'],
    ['э at the start', 'ˈɛ n d', 'энд'],
    ['ия at the end', 'ˈɪ n d i ə/a', 'индия'],
    ['о for the short a of Hungarian, as its dictionary has it', 'ˈɑ m i', 'оми', 'hu-hu'],
    ['but а for the long one', 'h ˈaː z', 'ҳаз', 'hu-hu'],
    ['ё for it after a j', 'f r ˈɑ n ts i j ɑ', 'фронциё', 'hu-hu'],
    ['н without г after a nasal vowel', 'f ʁ ˈɑ̃ s', 'франс', 'fr-fr'],
    ['ия for the diphthong of "here" as well', 'h ˈɪə', 'ҳия', 'en-gb'],
    ['н for a ŋ after a consonant', 'k ˈa p l ŋ k a', 'каплнка', 'sk-sk'],
    ['и for a weak vowel after a soft consonant', 'k u ɲ ɨ s ˈi d u', 'кунисиду', 'pt-pt'],
    ['я after a soft consonant', 'i j ˈu nʲ a', 'июня', 'ru-ru'],
    ['no ь for soft consonants of Slavic languages', 'ɲ ˈɛ ɡ ɔ v', 'негўв', 'hr-hr'],
    ['but one in others', 'e s p ˈa ɲ a', 'эспанья', 'es-es'],
    ['и for a j after ц', 'v e n ˈɛ ts j a', 'венеция', 'it-it'],
  ])('%s: %s', (_rule, ipa, expected, dialect) => expect(createTransliterator(packFor('cyrillic-uzbek', dialect ?? 'en-us'))(ipa)?.text).toBe(expected));

  it.each(Object.values(LANGUAGES).flat())('follows the rules of spelling in %s', (dialect) => {
    const spell = createTransliterator(packFor('cyrillic-uzbek', dialect));
    const words = readFileSync(`public/sample/${dialect}.tsv`, 'utf8').trim().split('\n').map((line) => spell(line.split('\t')[1]!)?.text ?? '');
    // нг at the start, э after a consonant, a vowel after й that has a letter with a j, ь before a letter without one,
    // and letters that the alphabet lacks.
    expect(words.filter((text) => /^нг|[бвгғджзйклмнпрстфхҳцчшь]э|й[аоу]|ь[аиуыэў]|[ыщ]/.test(text))).toEqual([]);
  }, 60_000);
});
