# Pronunciation data

| File | Source | Licence |
|---|---|---|
| `public/dict/en-us.tsv` | [CMUdict](https://github.com/cmusphinx/cmudict) | BSD 2-Clause |
| `public/dict/en-gb.tsv` | [Britfone](https://github.com/JoseLlarena/Britfone); words it lacks are derived from CMUdict | MIT, BSD 2-Clause |

Both files are generated: change `scripts/build-dict.ts` or `scripts/dict-convert.ts` and run `npm run build:dict`. Notices are in `public/dict/LICENSES.txt`.

Each line holds a word, a tab, and its pronunciations separated by `|`. Phonemes are separated by spaces and the stress mark sits on the vowel.

## Coverage

Measured on a [subtitle word list](https://github.com/hermitdave/FrequencyWords) with 50,000 entries, by share of running words: CMUdict knows 99.0 %, Britfone alone 95.7 %.

Share of running words respelled in Russian Cyrillic, by minimum match:

| Minimum match | American | British |
|---|---|---|
| 70 % | 99 % | 99 % |
| 80 % (default) | 89 % | 87 % |
| 90 % | 63 % | 57 % |
| 95 % | 32 % | 36 % |

## Not usable

The British list of [ipa-dict](https://github.com/open-dict-data/ipa-dict) is GPL-3.0 and would force that licence onto the whole extension.
