# Pronunciation data

| File | Source | Licence |
|---|---|---|
| `public/dict/en-us.tsv` | [CMUdict](https://github.com/cmusphinx/cmudict); slips are put right and missing names added from the [English Wiktionary](https://en.wiktionary.org), as extracted by [kaikki.org](https://kaikki.org/dictionary/) | BSD 2-Clause, CC BY-SA 4.0 |
| `public/dict/en-gb.tsv` | [Britfone](https://github.com/JoseLlarena/Britfone); words it lacks are from the [English Wiktionary](https://en.wiktionary.org), as extracted by [kaikki.org](https://kaikki.org/dictionary/), or derived from CMUdict | MIT, CC BY-SA 4.0, BSD 2-Clause |
| `public/dict/en-au.tsv`, `en-nz.tsv`, `en-sct.tsv` | Derived from the two above; words that the English Wiktionary has in the accent are from there | MIT, CC BY-SA 4.0, BSD 2-Clause |
| `public/dict/de-de.tsv` | [German Wiktionary](https://de.wiktionary.org), as extracted by [german-ipa-dict](https://github.com/devio-at/german-ipa-dict); [FrequencyWords](https://github.com/hermitdave/FrequencyWords) for the choice of words | CC BY-SA 4.0 |
| All others in `public/dict/` | [English Wiktionary](https://en.wiktionary.org), as extracted by [kaikki.org](https://kaikki.org/dictionary/); [FrequencyWords](https://github.com/hermitdave/FrequencyWords) for the choice of words | CC BY-SA 4.0 |
| `public/sample/*.tsv` | Words of [Wikipedia](https://dumps.wikimedia.org/other/cirrus_search_index/) articles with the pronunciations from above | CC BY-SA 4.0 |

The extension comes with the dictionaries compressed (`wxt.config.ts`), which makes them a fifth as large. In the repository they stay plain text, so that a change can be read line by line.

All files are generated: change the files of the language in `scripts/dict/` and run `npm run build:dict` (`-- en` limits it to one language). Notices are in `public/dict/LICENSES.txt`.

Each line holds a word, a tab, and its pronunciations separated by `|`. Phonemes are separated by spaces and the stress mark sits on the vowel. Full forms come before weak ones, so "you" is "yoo" and not "yə"; only "a", "an" and "the" keep the weak form first.

A weak vowel is followed by the letter it is written with: "season" is `s ˈiː z ə/o n`, and the Russian "Москва" `m a/o s k v ˈa`. No source has that. `scripts/dict/written.ts` works out which letters stand for which sounds, from nothing but all words and their pronunciations, and adds the letter where a vowel is weak in the language (`WEAK`): in English every schwa, in Russian an a or i without stress, in Catalan also a u. What the letters are for is told in [Matching sounds](architecture.md#matching-sounds); the bubble does not show them.

## Corrections to the sources

The build changes a few things that the sources handle differently from a reader:

- **Abbreviations that are spelled out**, such as "pm" and "tv", are left out, like words in capitals. "Ok" stays, as "okay" sounds the same.
- **Abbreviations that stand for a longer word**, such as "st", "nov" and "id", are left out if the source has the short sound or the wrong word. "Dr" is read as "doctor".
- **The endings "-ed" and "-es"** get the same vowel in all words where they make a syllable. CMUdict has two ways to write it.

An abbreviation that is a word itself, such as "no." and "fig.", is told on the page by its period if the text goes on after it. `src/lang/en/index.ts` lists these, as the same can be the end of a sentence where people write without capitals. "Am" is left out after a number.

### Slips of CMUdict

CMUdict has many names as someone read them who did not know them: "Kiribati" as it is spelled, or "Mauritius" without its "sh". Words have slips too, such as "cyclone" with the vowel of "sick". `scripts/dict/en-american.ts` replaces such an entry if two others agree against it: the American pronunciation of Wiktionary, and Britfone or, for a word that it lacks, the British one of Wiktionary. Consonants, the stressed syllable and its vowel count for that, but not where speakers of one country differ as well, as in "Harry". This puts about 500 words right, and their forms with them, such as "cyclones". Some 4,800 names that CMUdict lacks are added from Wiktionary. All of this happens before the other accents are derived.

### Tables of corrections

What no source has right stands in `scripts/dict/corrections/`, a file for each dialect with a word, its pronunciation and, where it is not obvious, a reason. The build puts these in place of what the sources have, and reports those that have become needless. Never correct `public/dict/*.tsv` themselves, as the next build would undo it.

Most entries are the names of countries and capitals, which each language should have. A few rules for them:

- **The usual name in the language counts**, not the local one: "Paris" has its s in English.
- **A name in the spelling of its own country is said as there**, with the sounds of the language, even if dictionaries also list what the letters suggest: "Kiribati" ends in an s, as "ti" is how its language writes that sound, and "Lesotho" is "le-soo-too". Languages with a spelling of their own, such as "Лесото", keep what they write.
- **Names only**, or single words whose sources are wrong. If several words have the same mistake, the rules of the language are the place to put it right.

## British English

Britfone has 15,000 words. For the other 109,000, the first of these that is there counts. The last column tells for how many words Britfone has the same pronunciation, among those that it has itself:

| Source | Same as in Britfone | Derived from American instead |
|---|---|---|
| The word of Britfone that it is a form of, as "bath" for "baths" | 98.5 % | 86.4 % |
| The English Wiktionary, entries for British English before those without an accent | 89.5 % | 74.4 % |
| The word of Wiktionary that it is a form of | 93.2 % | 85.4 % |
| Rules that derive it from American, for all others | | |

About 10,500 words differ from what the rules make of them. The rules cannot know where British has a long vowel ("bath"), a weak i ("carpet") or another word altogether ("lieutenant"). Words with several American pronunciations are still derived, as the readings of a homograph have to come from one source. So are words of up to three letters, as those are often abbreviations in Wiktionary.

## Australian, New Zealand and Scottish English

No free dictionary has these accents, and Wiktionary has only a few thousand words of each. But their vowels differ from British ones in the same way in nearly all words, so `scripts/dict/en-accents.ts` has a table for each. Scottish also needs the r of American, and the spelling for the vowel before it, as "bird", "heard" and "word" do not rhyme there. Compared with the words that Wiktionary has:

| Accent | Words compared | Right by the table | The same in British |
|---|---|---|---|
| Australian | 4020 | 82.9 % | 19.8 % |
| New Zealand | 2738 | 87.9 % | 9.3 % |
| Scottish | 1652 | 90.7 % | 4.5 % |

Where Wiktionary has a word, it is taken from there, and so are its forms: "loch" keeps its last sound in Scottish. Most of the words that differ have another weak vowel, on which authors do not agree. The notations of diphthongs are evened out: the one of "go" is /əw/ in Australia, /ɐw/ in New Zealand and /o/ in Scotland.

All of these are the broad accents that dictionaries describe. Speakers differ, above all in Scotland, where the end of "happy" is an /e/ for some and an /i/ for others.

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

## Languages from the English Wiktionary

The English [Wiktionary](https://en.wiktionary.org) has pronunciations for words of many languages. They are read from the extracts of [kaikki.org](https://kaikki.org/dictionary/), which are made with Wiktextract (Tatu Ylonen: *Wiktextract: Wiktionary as Machine-Readable Structured Data*, LREC 2022, pp. 1317–1325). The extracts have up to 1 GB and are replaced now and then, so they cannot be pinned: a later build may bring newer entries. The first build of a language downloads its extract and keeps what it needs in `node_modules/.cache/`; delete that file to get the current one.

`scripts/dict/from-wiktionary.ts` does the same for all of these languages, by a recipe for each:

- **Words:** the 200,000 most frequent ones of a list from subtitles, as far as they can be read, and all names that Wiktionary has a pronunciation for. Subtitles have few of the places and people that texts about a country are full of. With `readsNames`, the rules read the forms of names as well
- **Accents:** pronunciations are tagged with where they are used, and the recipe tells which ones suit a dialect
- **Notation:** `convert.ts` leaves out details that no script could show, and writes two consonants of one kind as a long one
- **Inflected forms** mostly have no pronunciation, but in some languages a mark for the stress. With it, rules of spelling can read them, where a language is regular enough. The build measures how many words the rules read as Wiktionary has them
- **Several pronunciations:** if they are different words, all are kept. The page then only respells the word if all come out the same in the script, as nothing tells which one is meant

How much of the running words in the list each language covers, and what is special about it:

- **Italian:** 93 %; extract of 30 October 2026. Wiktionary gives the stress of all forms of a verb, and the rules read more than 99 % of the words as it has them. Where the source has several readings, the standard one comes first, and an s between vowels is voiced, as in the north: "casa" like "rosa". Verbs with pronouns, such as "aiutarmi", are put together by the build, and words with an apostrophe, such as "dell'acqua", on the page. "Ancora" and some imperatives have two readings. English names are mostly missing
- **Spanish:** 97 %. The spelling tells nearly everything, so the rules read 99 % of the words as Wiktionary has them, and fill the gaps. Spain has the sound of "think" in "zapato", Latin America an s; "ll" is a j in both. What only happens in fast speech is left out, such as the g of "examen"
- **French:** 95 %. The rules only fill gaps, as they agree with Wiktionary for 92 % of the words. Words are always stressed at the end, which Wiktionary leaves out. The last consonant is the one before a pause, so "petit" has no t, even in "petit ami". "Plus" and "tous" have two readings each
- **Portuguese:** 96 % for either accent. Wiktionary has the base words, and the rules read most plurals and forms of verbs (6 % of running text), with 92 % agreement for Brazil and 87 % for Portugal, where vowels without stress vary. Brazil is a mix that most of its speakers would recognise: "cidade" ends in the sound of "jeep", an r at the start is an h, and the one before a consonant is that of São Paulo. Portugal is the accent of Lisbon
- **Dutch:** 95 %, with the pronunciation of the Netherlands, where g and ch are the same sound. The rules read 8 % of running text, mostly forms and compounds, but agree with Wiktionary for only 80 % of the words, as the spelling does not show the stress. Most differences are that alone, or a vowel that is hardly heard. The n of "-en" is kept, although many speakers drop it
- **Polish:** 95 %. The rules read 98 % of the words as Wiktionary has them, with the voicing that neighbouring consonants pass on, and fill the gaps (9 %)
- **Czech:** 93 %. The rules read more than 98 % of the words as Wiktionary has them, and fill the gaps (14 %), which are mostly forms, and words with "ne" in front
- **Hungarian:** 92 %. The rules read 99 % of the words as Wiktionary has them, and fill the gaps (9 %). The short "a" is written as /ɑ/ instead of the /ɒ/ of Wiktionary, as every script on offer writes it with its a
- **Russian:** 95 %. Forms are read by rules from the marks for stress that Wiktionary gives them. The sounds are broader than there: an o without the stress is an a, and an e there an i, but the finer shades of both are left out, as no script shows them. Texts mostly write "е" for "ё", so that both spellings are in the dictionary
- **Ukrainian:** 68 %, because a third of the word list is Russian. For the same reason the list lacks many forms, so all forms of all words are taken from Wiktionary, 360,000 of them. Of articles in Wikipedia they make up 90 % of the words. All words are read by rules of spelling from the marks for stress that Wiktionary gives them. `also` in the recipe asks for them, which also brings back words with an apostrophe, as the list cuts those in two
- **Greek:** 96 %. The spelling shows the stress and nearly every sound, so the rules fill what Wiktionary has no pronunciation for. An i that is no syllable of its own ("σπίτια") is a glide. Other scripts write the two th sounds as they do in Greek names (`GREEK_NAMES` in `src/engine/packs/index.ts`)
- **Finnish:** 95 %. Every letter has one sound and the stress is on the first syllable, so all words are read by rules. An i after another vowel closes the syllable and is stored as a j, as in "Heikki". Joined words that are missing are put together from their parts on the page
- **Turkish:** 91 %. Every letter has one sound, so all words are read by rules, also those with one more ending than Wiktionary lists. "I" and "İ" are different letters, which `lower` in `src/lang/words.ts` takes care of
- **Bulgarian:** 98 %. Forms are read by rules from their marks for the stress. Where Wiktionary only has the sounds, the stress is taken from them and the rest from the spelling, as it does not tell a weak "ъ" from "а"
- **Romanian:** 89 %. Forms without a pronunciation are read by the rules of spelling. The word list mostly has the older letters "ş" and "ţ", so that words are looked up with either hook
- **Slovak:** 94 %. Wiktionary only has about 10,000 words, but the spelling tells nearly every sound. Words with a letter or an ending that hardly any other language has are read by the rules as well
- **Croatian:** 96 %. Every letter has one sound, so the rules come first. Words that Wiktionary lacks are read as well if a letter or an ending shows that they are Croatian. The stress is only given for words with one or two syllables
- **Indonesian:** 91 %. The spelling tells all but whether an "e" is a schwa. Words with endings or beginnings that Wiktionary lacks have that from the word they come from
- **Catalan:** 90 % for either accent. The rules read 85 % of the words as Wiktionary has them for the centre (Barcelona) and 95 % for Valencia, and fill the gaps (12 %). In the centre, weak vowels are a schwa or a u, and a last r is mostly silent; Valencia keeps both, and has a v of its own. A form takes the kind of its e or o from its base word, but the stress from the spelling. The Balearic Islands have too few entries for a variant of their own
- **Swedish:** 96 %. The rules read 85 % of the words as Wiktionary has them and fill the gaps (26 %). They know which vowels are long, which endings of loanwords have the stress, and where k, g and sk are soft. The sound of "sju" is stored as ʂ, as it is said in the north and close to what other languages have; "rt" and "rn", which melt into one sound, stay two, and the e in front of an r, which is a little more open, stays an e, as every script writes them. The two melodies of Swedish are left out
- **Norwegian (Bokmål):** 94 %. Bokmål has no standard pronunciation; the one here is that of the southeast, which most entries of Wiktionary have. The rules read 76 % of the words as Wiktionary has them and fill the gaps (30 %). Most differences are the length of vowels in the second part of compounds, and letters that may be silent. A noun with "the" ends in a silent t, unlike a verb: "huset", but "kastet". The e in front of an r and the two melodies are treated as in Swedish. Pages declare Norwegian as `no` or `nb`; Nynorsk (`nn`) is another written language and left alone
- **Macedonian:** 99 %. Every letter has one sound and the stress is on the third syllable from the end, except in loanwords, so the rules read 99.9 % of the words as Wiktionary has them and fill the gaps (28 %). Where Wiktionary has two places for the stress, the rules decide. An "р" can be a syllable of its own ("држава"); where it has the stress, none is stored. "Сѐ" is mostly written with the è of another alphabet, so both are in the dictionary. Half of the articles in Wikipedia are about stars and galaxies and written by a program; `SERIES` in `scripts/build-sample.ts` leaves them out
- **Serbian:** all words but abbreviations. Every letter has one sound, and consonants are written as they are spoken, so `src/lang/sr/read.ts` reads any word on the page. The dictionary only has the 50,000 most frequent ones, which tells short words from abbreviations. Its counts come from subtitles that are mostly in Latin letters and are spelled in Cyrillic first. The stress is only given for words with one or two syllables. Only Cyrillic texts count as Serbian; those in Latin letters are mostly taken for Croatian

## Sample

`public/sample/` holds 2000 words per dialect that stand for running text: word, pronunciation, and occurrences per million. The first 500 are the most frequent words. The other 1500 are picked at even distances along the rest of the list, so that each stands for the words around it. The licence covers these files. `src/engine/packs/rarity/` holds a few figures per script that are calculated from them; it is taken to be free of that licence, as it contains none of the words, but this has not been checked by a lawyer.

The words come from about a million running words of Wikipedia articles, read as the extension reads a page: with its dictionaries, and with the same rules for abbreviations and words with two readings. `npm run build:sample` downloads the beginning of a dump for each language and needs the program `bzip2`. Old dumps are deleted after some weeks, so `DUMP` in `scripts/build-sample.ts` has to name a newer one then.

At first the counts came from film subtitles. Web pages have other frequent words, and shares were off by up to 12 percentage points. Compared with 1.5 million characters of Wikinews for each of four languages, which neither source contains, in Russian Cyrillic, Greek, hiragana and Korean at seven minimums:

| | Off by, on average | At most |
|---|---|---|
| Film subtitles | 4.1 points | 11.6 points |
| Wikipedia | 1.2 points | 2.8 points |

## Coverage

Measured on a [subtitle word list](https://github.com/hermitdave/FrequencyWords) with 50,000 entries, by share of running words: CMUdict knows 99.0 %, Britfone alone 95.7 %.

How many running words each script respells at which minimum match is listed in [Coverage](coverage.md).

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
