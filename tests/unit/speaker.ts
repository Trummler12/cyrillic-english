import { readFileSync } from 'node:fs';
import { packFor } from '../../src/engine/packs/index.ts';
import { isPhoneme, parseIpa, stripStress, withoutWritten } from '../../src/engine/phonemes.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';
import { judgeSentence } from '../../src/lang/detect.ts';
import { lookUp, parseDictionary } from '../../src/lang/dictionary.ts';
import { RULES } from '../../src/lang/rules.ts';
import { findWords } from '../../src/lang/words.ts';
import { type Dialect, languageOf, LANGUAGES, type ScriptVariant } from '../../src/shared/catalog.ts';

/** What the tests of a language ask over and over. */
export function speakerOf(dialect: Dialect) {
  const language = languageOf(dialect);
  const dictionary = parseDictionary(readFileSync(new URL(`../../public/dict/${dialect}.tsv`, import.meta.url), 'utf8'));
  const readings = (word: string): string[] => lookUp(dictionary, word, RULES[language]) ?? [];
  return {
    dictionary,
    /** How words sound, without spaces; several readings of one are divided by "|". */
    say: (words: string): string => words.split(' ').map((word) => withoutWritten(readings(word).join('|')).replaceAll(' ', '') || '-').join(' '),
    /** The same with the written letters of weak vowels. */
    written: (words: string): string => words.split(' ').map((word) => readings(word)[0]!.replaceAll(' ', '')).join(' '),
    spell: (variant: ScriptVariant, words: string): string => {
      const spell = createTransliterator(packFor(variant, dialect));
      return words.split(' ').map((word) => spell(readings(word)[0]!)!.text).join(' ');
    },
    /** Entries that would not work: unknown sounds, or full words without a stress. */
    faulty: (): string[] => [...dictionary].flatMap(([word, list]) => {
      const fine = list.split('|').every((ipa) => parseIpa(ipa).every((one) => isPhoneme(stripStress(one))));
      return fine && findWords(word, RULES[language].letters)[0]?.key === word ? [] : [word];
    }),
    /** The languages on offer that a sentence is clearly in. */
    detect: (sentence: string): string[] => Object.keys(LANGUAGES).filter((id) => judgeSentence(sentence, id) === 'yes'),
  };
}
