import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSample } from '../../src/engine/coverage.ts';
import { packFor } from '../../src/engine/packs/index.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';
import type { Dialect } from '../../src/shared/catalog.ts';

describe('Lao', () => {
  it.each([
    ['a vowel before its consonant', 'ɡ ˈeɪ m', 'ເກມ'],
    ['one before two consonants', 't ɹ ˈeɪ n', 'ເທຣນ'],
    ['one around its consonant', 'n ˈaʊ', 'ເນົາ'],
    ['ອ where no consonant comes first', 'ˈɪ n', 'ອິນ'],
    ['an a after ສ', 's k ˈuː l', 'ສະກູລ'],
    ['but not at the end of a syllable', 'f ˈeɪ s b ʊ k', 'ເຟສບຸກ'],
    ['ດ for the last t', 'n ˈɛ t', 'ເນັດ'],
    ['ບ for the last p', 'ˈæ p', 'ແອບ'],
    ['no r in "-ter"', 'k ə m p j ˈuː t ə ɹ', 'ເຄິມພິວເຕີ'],
    ['nor in "park"', 'p ˈɑː ɹ k', 'ພາກ'],
    ['an r that is heard', 'w ˈɜː ɹ i', 'ເວີຣີ'],
    ['ຍ for the end of a syllable', 'b ˈɔɪ', 'ບອຍ'],
    ['ຢ for its start', 'j ˈuː', 'ຢູ'],
    ['a silent last consonant', 't ˈaɪ m', 'ໄທມ໌'],
    ['ອ within a syllable', 'b ˈɔː l', 'ບອລ'],
    ['another sign at its end', 's ˈɔː', 'ຊໍ'],
    ['ຍ at the end of "India"', 'ˈɪ n d i ə', 'ອິນເດຍ'],
    ['ຽ before a consonant', 'm ˈɪ l i ə n', 'ມິລຽນ'],
    ['one letter for s and "sh"', 'ʃ ˈuː', 'ຊູ'],
    ['the zw of German', 'ts v ˈaɪ', 'ໄຊວ', 'de-de'],
    ['າ for the last a', 'd ˈeɪ t ə', 'ເດທາ'],
    ['but not in British, where it can be "-er"', 'd ˈeɪ t ə', 'ເດເທິ', 'en-gb'],
    ['no r after other vowels in German', 'v ˈɪ ʁ t', 'ວິດ', 'de-de'],
    ['but the l of "child"', 'tʃ ˈaɪ l d', 'ໄຊລ໌ດ໌'],
    ['an open o before it', 'd ˈɔ ʁ t', 'ດອດ', 'de-de'],
    ['nor at the end in French', 'p ˈu ʁ', 'ພູ', 'fr-fr'],
  ] as [string, string, string, Dialect?][])('%s: %s', (_rule, ipa, expected, dialect) => {
    expect(createTransliterator(packFor('lao-standard', dialect ?? 'en-us'))(ipa)!.text).toBe(expected);
  });

  it.each(['en-us', 'en-gb', 'de-de', 'it-it', 'fr-fr', 'ru-ru'] as const)('places each vowel correctly in the words of %s', (dialect) => {
    const { ipa } = parseSample(readFileSync(`public/sample/${dialect}.tsv`, 'utf8'));
    const spell = createTransliterator(packFor('lao-standard', dialect));
    // Only Lao signs, none without a consonant, and no two on one.
    const word = /^(?:[ເແໂໄ]?[ກ-ຮ][ັິີຶຸູົໍ]?໌?[ະາຽ]?)+$/u;
    expect(ipa.map((one) => spell(one)?.text ?? '').filter((text) => !word.test(text))).toEqual([]);
  });
});
