# Adding a script or language

The type check and `tests/unit/catalog-complete.test.ts` name whatever is missing, so the order of the steps does not matter.

## A script, or a variant of one

1. **Catalog:** add the variant to `scripts` in `src/shared/catalog.ts`, and to `LOOKALIKES` if it is easily mistaken for another script. A spelling in Latin letters also belongs in `SPELLS_LIKE`, so that every language but its own is respelled in it.
2. **Pack:** describe its letters in `src/engine/packs/<variant>.ts` and list it in `PACKS` and `BONUSES` in `index.ts` next to it. Lists have one entry per line, so that branches which add different ones are easy to merge. Letters are given with the sounds that readers of the script know them by, not with English ones. `src/engine/script-pack.ts` has the rules to choose from; see [Matching sounds](architecture.md#matching-sounds). If names spell weak vowels by their written letter, `follows` says which ones: `ALL_LETTERS`, unless the script has a letter or a vowel of its own for a schwa.
3. **Names:** add `script_…` and `variant_…` to every file in `public/_locales/`, with the names that the Unicode locale data (CLDR) has, as `new Intl.DisplayNames(locale, { type: 'script' })` gives them; and an option to the form in `.github/ISSUE_TEMPLATE/2-transcription.yml`. A new script or language also needs its name as its own readers write it, in `src/shared/own-names.ts`. The README lists the scripts as well, and the [roadmap](../../ROADMAP.md) gets a tick.
4. **Default match and rare letters:** create `src/engine/packs/rarity/<variant>.json` with `{ "description": "", "inputs": {} }` and an empty object for each dialect, and run `npm run build:rarity`, which works out only the pairs that are out of date. For a new dialect, running it is enough. It also writes how well the script suits each word of the samples, to `public/sample/levels/`, and the minimum match that each pair starts with; the shares of respelled words behind it are in [Coverage](coverage.md), which `npm run rate:coverage` writes. The file has a line for each dialect, so that the values of a letter can be compared between languages. No values means that hardly any word would change; the popup then leaves out the setting. Look through what favouring rare letters does at its start value. If it makes words wrong, because the place in a word decides between letters, as in Belarusian, name the ones that can really be swapped in `favoured`, or give the pack `distinct: true` if there are none.
5. **Tests:** write down typical words and every special rule, as in `tests/unit/greek.test.ts`. These tests favour no letters; `tests/unit/start-value.test.ts` spells as on a page where no setting was changed.

## A dialect or language

1. **Catalog:** add it to `languages`, and the script it is written in to `WRITTEN_IN`.
2. **Data:** let `scripts/dict/<language>.ts` provide the words and their pronunciations, and list it in `scripts/build-dict.ts`. `npm run build:dict -- <language>` writes `public/dict/<dialect>.tsv`, and `npm run build:sample -- <language>` then `public/sample/<dialect>.tsv`; see [Pronunciation data](pronunciation-data.md). Check the licences. For a language of the English Wiktionary, a recipe for `scripts/dict/from-wiktionary.ts` is enough; the report of the build names what is missing or unclear.
3. **Rules:** describe the letters, abbreviations and readings in `src/lang/<language>/` and list them in `src/lang/rules.ts`. If words are read the same wherever they stand, `commonRules` does it. `src/lang/detect.ts` needs its function words and its alphabet, if it lacks them.
4. **Sounds:** add sounds that no language had before to `src/engine/phonemes.ts` and `sounds.ts`. That alone leaves all letter values as they are, while a change to `phonetics.ts` makes those of every pair out of date. A language with only one e and one o belongs in `ONE_MID` in `src/engine/packs/index.ts`, and one whose weak vowels are written with letters of other vowels in `WEAK` in `scripts/dict/written.ts`.
5. **Names, rare letters and tests** as above, and words for `src/lang/examples.ts` and an article for `src/shared/example-pages.ts`.

## Changing letters or sounds

No one can look through 25 scripts in every language after a change, so two scripts tell where to look:

- `npm run compare -- main` lists which words of running text are spelled differently from `main`, how many of them show at the minimum match a pair starts with, which words come to show or no longer do, and how that start moves. The 20 most frequent words of each pair are enough to judge by. Names of scripts or languages limit it to those: `npm run compare -- main greek en`. After a merge on GitHub, `origin/main` is the newer state
- `npm run rate:names` compares the spellings of 4,700 English names with the usual ones and writes [the figures by script](names.md). They should not get worse without a reason, which belongs in the pull request

## Merging branches that add different ones

Both sides of a conflict in a list are kept. `messages.json` has one text per line; if both sides added one at the end, a comma is missing between them.

Branches that add different languages also clash in every file of `src/engine/packs/rarity/`, in `public/sample/levels/` and in `src/shared/default-matches.json`. Merge `src/shared/catalog.ts` by hand, then take either side of the rest and work out what it lacks: `git checkout --ours src/engine/packs/rarity public/sample/levels src/shared/default-matches.json && npm run build:rarity`.

The files that scripts write are not merged by hand: `npm run build:rarity` and `npm run rate:coverage` bring them up to date afterwards. That is also needed without a conflict if one branch added a language and the other a script, as they lack the values for each other.
