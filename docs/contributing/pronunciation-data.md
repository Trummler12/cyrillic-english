# Pronunciation data

| File | Source | Licence |
|---|---|---|
| `public/dict/en-us.tsv` | [CMUdict](https://github.com/cmusphinx/cmudict) | BSD 2-Clause |
| `public/dict/en-gb.tsv` | [Britfone](https://github.com/JoseLlarena/Britfone); words it lacks are derived from CMUdict | MIT, BSD 2-Clause |
| `public/dict/de-de.tsv` | [German Wiktionary](https://de.wiktionary.org), as extracted by [german-ipa-dict](https://github.com/devio-at/german-ipa-dict); [FrequencyWords](https://github.com/hermitdave/FrequencyWords) for the choice of words | CC BY-SA 4.0 |
| `public/sample/*.tsv` | Word counts of [FrequencyWords](https://github.com/hermitdave/FrequencyWords) with the pronunciations from above | CC BY-SA 4.0 |

All files are generated: change the files of the language in `scripts/dict/` and run `npm run build:dict` (`-- en` limits it to one language). Notices are in `public/dict/LICENSES.txt`.

Each line holds a word, a tab, and its pronunciations separated by `|`. Phonemes are separated by spaces and the stress mark sits on the vowel. Full forms come before weak ones, so "you" is "yoo" and not "yə"; only "a", "an" and "the" keep the weak form first.

## Corrections to the sources

The build changes a few things that the sources handle differently from a reader:

- **Abbreviations that are spelled out**, such as "pm" and "tv", are left out, like words in capitals. "Ok" stays, as "okay" sounds the same.
- **Abbreviations that stand for a longer word**, such as "st", "nov" and "id", are left out if the source has the short sound or the wrong word. "Dr" is read as "doctor".
- **The endings "-ed" and "-es"** get the same vowel in all words where they make a syllable. CMUdict has two ways to write it.

An abbreviation that is a word itself, such as "no." and "fig.", is told on the page by its period if the text goes on after it. `src/lang/en/index.ts` lists these, as the same can be the end of a sentence where people write without capitals. "Am" is left out after a number.

## German

Wiktionary has 700,000 words, forms included. Those that occur at least twice in a list of words from subtitles are kept, 167,000 of them. They make up 94.8 % of the running words there; most of the rest are names and foreign words.

- **Several pronunciations:** the source has them in alphabetical order, so `scripts/dict/de.ts` picks one by rules: "-ig" as in "ich", "-en" with an n, "daran" stressed on the second syllable. The most frequent words that these rules get wrong are listed there, as well as a few that the source lacks, such as "darum".
- **Capitals:** about 350 words are pronounced differently with a capital, such as "weg" and "Weg". The second pronunciation then begins with `^`. At the beginning of a sentence, such a word stays as it is, unless hardly anyone means the one without a capital, as with "Daten", or only the stress differs, as with "Unterschied".
- **Two words with the same spelling,** such as "modern" and "umfahren", are left out.
- **Swiss spellings** get the pronunciation of the word with ß: "Strasse" has a long a. "Masse" and "Busse" are words of their own.
- **The weak e,** as at the end of "Schule", is stored as ɘ and shown as ə. It is closer to an e than the English one, and scripts write it with an e.
- **Compounds:** no list has them all, so `src/lang/de/compounds.ts` puts the pronunciation of an unknown word together from words that are listed, such as "Gericht", s and "Mediziner". It gives up if two ways to cut the word sound different. Of 41,000 longer words that Wiktionary has and the list lacks, about 36 % come out right and 2 % wrong. The rest, mostly inflected forms, stay as they are.
- **Entries without a pronunciation** are English names and words that would pass for compounds, such as "Marshall" ("mars" and "hall"). They stay as they are.
- **Not covered:** "er" at the end of a word as an r. It is a vowel in the standard language, so "Vater" ends in a.

## Sample

`public/sample/` holds 2000 words per dialect that stand for running text: word, pronunciation, and occurrences per million. The first 500 are the most frequent words. The other 1500 are picked at even distances along the rest of the list, so that each stands for the words around it. Contractions such as "don't", which the list splits, are put together again. The counts come from film subtitles, so shares on web pages differ a little. The licence covers these files. `src/engine/packs/rarity/` holds a few figures per script that are calculated from them; it is taken to be free of that licence, as it contains none of the list, but this has not been checked by a lawyer.

## Coverage

Measured on a [subtitle word list](https://github.com/hermitdave/FrequencyWords) with 50,000 entries, by share of running words: CMUdict knows 99.0 %, Britfone alone 95.7 %.

Share of running words respelled, by minimum match, as printed by `npm run rate:coverage`. This follows from the sample above, so words that the dictionaries lack do not count:

| Script | Dialect | At its default | 70 % | 75 % | 80 % | 85 % | 90 % | 95 % |
|---|---|---|---|---|---|---|---|---|
| cyrillic-russian | en-us | 88 % (85 %) | 100 % | 95 % | 90 % | 88 % | 63 % | 31 % |
| cyrillic-russian | en-gb | 77 % (85 %) | 100 % | 94 % | 86 % | 77 % | 54 % | 30 % |
| cyrillic-russian | de-de | 100 % (83 %) | 100 % | 100 % | 100 % | 99 % | 70 % | 33 % |
| cyrillic-ukrainian | en-us | 87 % (85 %) | 97 % | 96 % | 90 % | 87 % | 66 % | 30 % |
| cyrillic-ukrainian | en-gb | 85 % (85 %) | 97 % | 95 % | 90 % | 85 % | 57 % | 32 % |
| cyrillic-ukrainian | de-de | 100 % (85 %) | 100 % | 100 % | 100 % | 100 % | 82 % | 49 % |
| greek-modern | en-us | 93 % (83 %) | 100 % | 99 % | 95 % | 86 % | 51 % | 31 % |
| greek-modern | en-gb | 88 % (83 %) | 100 % | 99 % | 95 % | 78 % | 45 % | 27 % |
| greek-modern | de-de | 93 % (85 %) | 100 % | 100 % | 99 % | 93 % | 72 % | 40 % |
| hangul-korean | en-us | 79 % (80 %) | 93 % | 85 % | 79 % | 63 % | 37 % | 22 % |
| hangul-korean | en-gb | 78 % (80 %) | 93 % | 84 % | 78 % | 65 % | 39 % | 22 % |
| hangul-korean | de-de | 84 % (80 %) | 99 % | 92 % | 84 % | 58 % | 33 % | 17 % |
| kana-hiragana | en-us | 73 % (80 %) | 95 % | 87 % | 73 % | 43 % | 27 % | 15 % |
| kana-hiragana | en-gb | 72 % (80 %) | 95 % | 87 % | 72 % | 45 % | 29 % | 16 % |
| kana-hiragana | de-de | 87 % (80 %) | 100 % | 99 % | 87 % | 63 % | 38 % | 19 % |
| kana-katakana | en-us | 73 % (80 %) | 95 % | 87 % | 73 % | 43 % | 27 % | 15 % |
| kana-katakana | en-gb | 72 % (80 %) | 95 % | 87 % | 72 % | 45 % | 29 % | 16 % |
| kana-katakana | de-de | 87 % (80 %) | 100 % | 99 % | 87 % | 63 % | 38 % | 19 % |

## Words with two readings

The rules in `src/lang/en/homographs.ts` were tuned on the training part of [WikipediaHomographData](https://github.com/google-research-datasets/WikipediaHomographData) (Apache-2.0), which labels about 100 sentences for each of 162 words. The data is not part of this repository. `npm run rate:homographs` downloads it and rates both parts; with words after `--`, it lists their training sentences that come out wrong. On the other part, with 1615 sentences that the rules were not tuned on:

| | Right | Wrong | Left in Latin letters |
|---|---|---|---|
| American | 85.0 % | 3.7 % | 11.4 % |
| British | 85.6 % | 3.7 % | 10.7 % |

The labels name a reading and not a pronunciation of the dictionaries, so each pronunciation counts as the reading that it is closest to. Sentences whose word the extension does not touch count as left in Latin letters.

Where a source has only one reading and the other differs in a regular ending, such as the verb "implement", `npm run build:dict` adds it. A shift of the stress cannot be derived, so these words stay as they are where the missing reading is meant; `language.test.ts` lists them.

## Not usable

The British list of [ipa-dict](https://github.com/open-dict-data/ipa-dict) is GPL-3.0 and would force that licence onto the whole extension.
