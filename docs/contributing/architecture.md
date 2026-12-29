# Architecture

## Where things are

| Folder | Holds |
|---|---|
| `entrypoints/` | What the browser starts: the script in web pages, the background script, and the popup and options page. `popup/` is divided by the parts of the popup |
| `src/dom/` | Everything that touches a web page: finding text, showing the respelling, the bubble |
| `src/engine/` | From IPA to letters, without any browser: sounds, distances, rare letters, and in `packs/` one file for each script |
| `src/lang/` | Source languages: telling them apart, finding words, choosing a pronunciation |
| `src/shared/` | What several of these need: the catalog of languages and scripts, settings, messages, defaults |
| `src/ui/` | Building blocks of the popup and options page, which know no single language or script |
| `src/styles/` | All styles. `page.css` is for web pages, the others are for the extension's own pages |
| `public/` | Copied into the extension as it is: dictionaries, word samples, icons, texts |
| `scripts/` | Build the dictionaries and letter values, and measure |

The place and the format of `public/_locales/<language>/messages.json` are set by the browsers: an object with `message` for each text, and `$1` to `$9` for what is filled in. The browser picks the language of the interface; it is English where there is none for it. Languages that inflect names have wordings such as "Remove: $1", so that a name always fits in as it is. To add an interface language, translate every text of `en`; the tests check that none is missing, that the same values are filled in, and that everything fits into the popup.

## From page text to respelling

1. `src/dom/blocks.ts` collects text nodes and groups them by block, so that a sentence with links or bold words stays one sentence. Code, inputs, editable areas, and anything marked `translate="no"` are left out. Elements the user switched off (`src/dom/parts.ts`) and inline elements declared in another language stay as they are, but still count when their sentence is judged. A link around a whole teaser, with a heading or a paragraph in it, does not count as a link, nor does one in a heading: on news sites, that is up to 80 % of the text.
2. `src/lang/detect.ts` decides per sentence which of the languages that are on it is in, if any, by counting function words of more languages than are on offer. A language whose alphabet lacks letters of the sentence is not considered. Undecided sentences, such as headings, follow their neighbours or the declared page language.
3. The background script looks the words up. It holds one dictionary for all tabs. It also holds all scripts, of which a page only gets those that are switched on.
4. For English, `src/lang/en/homographs.ts` picks between pronunciations such as "lead" and "lead" by the neighbouring words, as long as no punctuation stands between, and tells "Polish" from "polish" by the capital. For German, the capital decides alone, see `src/lang/de/index.ts`. If that does not settle it, a word gets its usual reading, provided that this is right in about nine of ten such sentences. This covers the words listed there; any other word gets the first pronunciation in the dictionary. Languages that share `src/lang/common.ts` never choose. Where the reading stays open, a word is respelled only if all its readings are spelled the same. Otherwise it stays in Latin letters: skipping a word is better than teaching a wrong sound.
5. `src/engine/transliterate.ts` finds the letters of the script whose own sounds come closest to the word's IPA, and rates the match. Below the user's minimum the word stays as it is.
6. `src/dom/renderer.ts` shows the result, and `src/dom/respeller.ts` keeps up with changes to the page.

## Display without touching the text

The original word stays in the page at font size 0, and the respelling is a CSS pseudo-element, which is never part of a selection. Copying, screen readers and extensions like [Read Aloud](https://addons.mozilla.org/firefox/addon/read-aloud/) therefore get the original, and so do page scripts that read `textContent` or `innerText`.

Some cases need extra care:

- **Copies** would carry the extension's elements and styles along. The selected text is put back as it was for the moment in which the browser collects the copy. For dragged text only the styles are switched off.
- **Frameworks** such as React keep references to their text nodes. The page's node is emptied but stays where it was; when the page writes to it or moves it, the respelling follows. A node that leaves the page gets its text back at once, so it is intact if it returns.
- **`normalize()`** deletes empty text nodes, and so the page's emptied ones, which looks as if the page had removed its text. An empty node of the extension's own at the end of each respelled text tells the two apart: `normalize()` deletes it too, and the text is then put back.
- **Long pages** are respelled only in view and up to one view's height around it, nearest first. Every respelled word adds elements that the browser has to lay out, which is what makes a long page slow. The rest waits in an `IntersectionObserver` until the reader comes closer, and folded text until it is opened. What was respelled stays so, and after a change of settings it follows once it is near again. Small changes are handled at once, wherever they are. Areas that the browser skips through `content-visibility: auto` are not measured, as measuring would force a layout of each one.
- **Text in progress** is left alone until it has not changed for a quarter of a second, because a page may still be appending to it. Text that has grown at its end waits three seconds. For the same reason the first run waits until the page has loaded. The exception is text that was respelled a moment ago and that the page replaces with the same text: it is respelled before the browser paints, so that it does not flicker. For the same text this happens at most once in a quarter of a second, because a page that guards its content would otherwise answer each time and never get to paint.
- **New settings** for the spelling change only the words they concern. Another dialect or other parts of the page start anew. Tabs out of sight take over new settings once they are looked at, as otherwise all open tabs would work at the same time.
- **Translation by the browser** takes each respelled word for a text of its own, and Firefox even loses the text around it. Chrome and Firefox both declare the new language at the root element before they collect the text. All text is given back at that moment, and from then on only text in the new language is respelled, marked with `translate="no"`, so that Firefox does not translate it once more. When the page returns to its first language, everything is as before.
- **Areas that become editable** are restored, so that an editor does not save the extension's elements.
- **Clicks** go through the respelled words to the page's own element. The bubble therefore finds its word by position.

## Web components and frames

**Shadow roots** are read like the rest of the page, each as a text of its own. `src/dom/trees.ts` has what crosses their borders, as the usual DOM methods end there. Text shown through a slot is read where the page wrote it and not a second time in the component. No event tells when an element gets a shadow root, so elements with a hyphen in their name are checked again for about a quarter of a minute after they turned up, and whenever the page changes. The styles of the page do not reach into a shadow root; `src/dom/shadow-styles.ts` adds them there. A component that leaves the page is restored completely.

**Frames** each run a content script of their own, which starts only once the frame is in view and large enough to read, as many only serve adverts or tracking. A frame cannot see which page it is on, so it asks for the address through the background script. It is left out if the page is excluded, or its own site. A frame without an address counts as the site that made it, but a frame of a third site inside an excluded one is respelled, as nothing of the excluded site is in it. Within one site, it also follows the element it is in, for example one marked `translate="no"`. The page hides its bubble when one comes up in a frame.

**Pages edited as a whole** through `document.designMode`, which some editors use in a frame, are left alone.

## Excluded sites and pages

`src/shared/exclusions.ts` holds the rules. A site covers its subdomains, a page is one address. A page entry without a query fits every query, one with a query only that one. "www.", a slash at the end of the path and the fragment never matter. The popup asks the content script for the address of the tab, which avoids the `tabs` permission and its warning at installation. The list is stored on the device and not synced.

## Languages and scripts

`src/shared/catalog.ts` lists what the popup offers, each with its variants (dialects, or alphabets such as Russian within Cyrillic). The user's own lists are synced. Entries that only a later version knows are not shown, but stay in the list, as an older version on another device would otherwise delete them everywhere.

**Several scripts:** a word goes to the first script in the list that matches it well enough. No word is ever shown in two scripts. **Several languages:** all that are on take part. Each sentence is in one of them at most, and its words are looked up in the dictionary of that language. What is specific to a language is in `src/lang/<language>/`: the letters of its words, its abbreviations, and how to choose between two readings. A part of a sentence that the page declares to be in another language stays as it is.

**Minimum match:** every pair of dialect and variant has its own, because the same value means something else for each. At 85 %, 87 % of running American text is respelled in Russian Cyrillic and 77 % in Greek, but only 35 % in kana, which has to add vowels. So each pair starts with a value of its own, the highest one at which enough words are still respelled: 95 % if 90 % of the words are left there, 85 % if it takes that to keep 75 % of them, and 80 % at the lowest, with a straight line in between (`ENOUGH_WORDS` in `src/shared/config.ts`). For American English, that is 86 % for Russian Cyrillic, 85 % for Greek and 83 % for katakana. A higher start does not only drop words that sound wrong: it drops all words with a sound that the script only comes close to, and with them whole letters. With 70 % and 50 % instead, German in Russian Cyrillic would lose "nicht" and with it most of its х. `npm run build:rarity` works the values out from the [sample of words](pronunciation-data.md#sample) and writes them to `src/shared/default-matches.json`; nobody has to choose one for a new script or language. Only values other than the start are stored, so the storage grows with what the user touches and not with the number of possible pairs.

**Even shares:** marks on a slider show where a script would get as many words as another one, or as it gets itself in another language. What a script gets depends on all scripts above it and their minimums, so a table of all combinations is out of the question, and a table for pairs would only approximate three scripts or more. `src/engine/coverage.ts` instead goes through a sample of 2000 weighted words per dialect and gives each word to its script, as on a page. This takes any number of scripts in any order into account. With a sample of half that size, the shares of three scripts were off by less than one percentage point, and by 0.15 on average, compared with 50,000 words. There is no mark where the shares jump past each other or hardly any words are left. Of positions that differ by no more than one word in a hundred, the mark takes the highest, as a script can get nearly all words over a long part of the slider. How well a script suits each word is worked out beforehand by `npm run build:rarity` (`public/sample/levels/`), so that the marks are there at once. Marks at the same place are shown as one with a part for each; `src/ui/marks.ts` has the rules.

**Place of a new script:** a new script goes to the end of the list. Below a script that suits nearly all words, one that suits only half of them, such as kana, would hardly come up, so it goes above that one instead. Whether it does follows from the same samples, with the languages and minimums that are set: it has to give the one of the two scripts that gets fewer words at least ten percentage points more (`src/ui/place.ts`). That holds for kana and Hangul next to most other scripts, depending on the language. Those others suit much the same words as each other, so their order hardly changes how even the shares are. What the user arranges afterwards stays.

**Languages left out of a script:** each slider for the minimum match has a checkbox once there are several languages. A language that is itself written in a script starts without it there, as Russian in Cyrillic would mostly give the same words. It can still be switched on, for example to read Russian in Kazakh letters.

**Colour:** a script can shift the colour of its words. The hue is mixed into the page's own colour, so that links stay links. How strongly depends on the lightness of the text, which also tells dark pages from light ones: dark text shows no hue unless it gets lighter and more colourful, while white text on a coloured button must not get much darker. `DARK_TEXT_BOOST` in `src/shared/config.ts` sets how much; the other values that are a matter of taste are there too, such as defaults and the ends of sliders. Text with a contrast of 4.5:1 keeps at least 3:1 even at full strength. The exception is dark text on a background of medium lightness, such as a green button, which can fall below that at full strength. With a blue hue, dark text comes closer to the colour of ordinary links. Browsers that cannot derive one colour from another use a fixed lightness, which costs more contrast and lets transparent text shine through.

## Matching sounds

Language and script never meet directly; both are described in IPA. The dictionary gives the sounds of a word, and a script pack in `src/engine/packs/` gives the sounds of each letter or letter group as readers of that script pronounce it. A new script or source language therefore needs no table for each pair.

`src/engine/sounds.ts` describes the sounds, and `phonetics.ts` measures how far two of them are apart, from 0 to 1. Vowels are compared by height, backness and rounding, consonants by place, manner, voicing and hiss. The weights are set by hand and are the place to tune results.

The match of a word is 1 minus the root mean square of its distances. Squaring makes one missing sound count more than several slightly shifted ones, and a short word suffers more than a long one: "the" reaches 79 %, as Cyrillic has only a usual letter for th and no close one, "large" 90 %.

**Whose ear counts:** the letters are for people who learn to read a script, so what counts is what readers of it know a letter by. Every pack follows the same principles:

1. A letter counts with the sound it has by itself and with stress. That is what learners are taught first
2. If a script has no letter close to a sound, the usual one in loanwords is right, at a small cost: т for th, as in "Смит"
3. That readers weaken a letter without stress may make it cheaper there, but does not decide which one it is. A Russian о without stress sounds like an а, and is no less an о
4. A weak vowel has no colour of its own, so its written letter decides, see below

**Weak vowels:** the schwa is in the middle of all vowels, about as far from an а as from an е or an о. Which one comes closest would be left to chance, but readers do have an expectation: "season" is "сизон", "American" is "американ". The dictionaries therefore keep the written letter behind such a vowel ("ə/o"), and `phonetics.ts` compares it with the full sound of that letter, on top of a fixed cost (`WEAK`), as no letter is exactly right. Scripts with a letter for the schwa itself, or a vowel that comes with every consonant, do not follow all letters: in Bulgarian, "season" is "сизън". Each pack lists those it does (`follows`), as found out from the usual spellings of names. The sound alone decides over the others, and over vowels without a mark, as in "little" and in the British "later", whose e is only there because of its r. In languages where weak vowels sound like other ones, all scripts follow the letter: "Москва" has an о everywhere, though it is heard as an а.

**One e, one o:** many languages have a single e, somewhere between é and è, and dictionaries write it with either sign by habit. For these languages (`ONE_MID` in `src/engine/packs/index.ts`), any letter for an e is right, and so for o. Otherwise the same е would be worth 100 % in Polish and 84 % in Spanish.

**Sounds of German:** ü and ö are front vowels with rounded lips. Front vowels are told apart by their rounding ("Kiefer" and "Küfer"), so it counts for more there than among back vowels. That keeps "ü" from turning into a plain i. Scripts without such a sound spell it as loanwords do, at a small cost: "ю" for ü, "е" for ö. All kinds of r count as made in the same place, as every script writes the German one with its own r.

**Hard and soft consonants:** in Russian, some vowel letters change the consonant before them. A soft consonant glides into the vowel through a short i, which goes unnoticed before a vowel like i but is clearly heard before one like a or u. `softening` in `phonetics.ts` therefore derives the cost from the vowel instead of using a fixed one. Some consonants are always hard or always soft, whatever follows, and say so in the pack with `leaves`. As the best letter then depends on the one before it, `transliterate.ts` keeps the cheapest spelling for each kind of preceding letter and not only one per position.

**Sounds of other languages:** a soft consonant of the source glides into a vowel in the same way ("ʲ"), so that "нет" fits a soft n and a hard one costs a little: after a consonant, loanwords have an е even if it stays hard, as in "тест", and an э is rare. Where no vowel follows, soft n, l, t and d have sounds of their own, for which Cyrillic has "нь", "ль", "ть" and "дь"; other scripts take them for the hard ones. Vowels through the nose are a vowel and a nasal that sounds nearly like any other. A long consonant begins twice, as in "пицца". Not all scripts write it so: `doubled` limits it.

**Ukrainian next to Russian:** the two alphabets share most letters, but not all of their sounds: и is a short i in Ukrainian and a long one in Russian, е has no j, and г stands for h, with ґ for g. The pack follows the Ukrainian orthography of 2019 ([changed rules with comments](https://philosophy.karazin.ua/ua/kafedra/metod_ua/pdf/redko_pravops.pdf)) for loanwords where no letter fits an English sound: в for w (§ 124), but у in "шоу" (§ 133), г for h (§ 122), е for the vowel of "bird" (§ 135). After consonants that stay hard, an apostrophe comes before a j, as in "м’юзик". It is no letter, so favouring rare letters leaves it out.

**Syllables:** kana stands for whole syllables, so `kana.ts` builds its table from rows of consonants and vowels, once for short and once for long vowels. The spelling follows the [cabinet notice of 1991 on loanwords](https://www.bunka.go.jp/kokugo_nihongo/sisaku/joho/joho/kijun/naikaku/gairai/index.html): "ー" for long vowels, "ン" before any consonant, an r without a vowel after it dropped as in "カー". A consonant without a vowel gets one that is heard, which costs match; less so for "ス" and "ク", whose vowel is only whispered. The doubling in "キャット" is limited to the end of a word by `atEnd`, as "captain" is "キャプタン". Most syllables with u are marked as `full`, so that their vowel cannot stand for a w: "forward" is "フォーワード", not "フォールアード". Hiragana uses the same table. Each kana is a syllable of its own, so rare ones cannot stand in for others: "bad" would become "ベッド", which is "bed". The pack says so with `distinct`, and the popup leaves out the setting for rare letters.

**Syllable blocks:** Hangul has letters for single sounds, but writes them as one block per syllable. `hangul.ts` lists the letters by themselves, as first consonant, vowel and last consonant, and the engine puts them together with Unicode normalisation: "ᄏ", "ᅢ" and "ᆺ" to "캣". Which letter can follow which is told by positions of its own, with a "~" in front, and `notAtEnd` keeps a first consonant from ending a word. The spelling follows the [rules of 1986 on loanwords](https://korean.go.kr/kornorms/regltn/regltnView.do?regltn_code=0003): a stop closes the syllable after a short vowel, as in "북" for "book", and gets a vowel elsewhere, as in "케이크" for "cake". f, v, z and th have no close sound in Korean, only a usual letter, so words with them match less well. Some letters sound the same, such as "ㅐ" and "ㅔ", but which one is right is a matter of spelling, so the pack is `distinct` as well.

**Vowels as signs:** in most scripts of India, a consonant is read with a vowel of its own, and other vowels are signs on it. A mark takes the vowel away, and joins the consonant to the next one. `abugida.ts` has what these scripts share, and each pack says which letters are joined, as habits differ: "website" is joined nowhere, "school" everywhere. Gujarati is worked out from Hindi, and Kannada from Telugu, as their letters come in the same order in Unicode.

**Vowels before their consonant:** Thai and Lao write some vowels before the consonants they follow in speech: "เก" is read "ke". Their packs list them in the order of speech and name them in `leading`, and the engine moves them.

**Vowels that go by the consonant:** In Khmer, a sign for a vowel is read in one of two ways, by the series of the consonant before it, and most sounds have a letter in each series. The pack needs nothing from the engine for that: it lists both letters, each leaves a position of its own behind, and every vowel follows the one it is read right after.

**Habits by language:** a script can treat languages differently: Korean writes "Stadt" as 슈타트, but "cat" as 캣. Many scripts write the vowels of "day" and "go" as a plain e and o. That fits English, but would take the j from the Polish "jej", so it is limited to English, and for the o also to Portuguese. `only` and `except` limit a letter to languages or dialects, and `packFor` gives the letters for a dialect. The usual habit is the one without a limit or with `except`, so that a new language works before anyone has looked at it. `strict` keeps ㅊ, which stands for ts, from being used for a t and an s of two syllables, as in "outside".

**Letters that change each other:** in Greek, two letters often stand for one sound: "ντ" is read as d, "ου" as u, "αι" as e. The pack therefore says after which letters another one may not follow, or is read differently (`after`, `notAfter`, `leaves`). "Want" ends in "ντ" for lack of another way to write it, and is rated as if it ended in d. After α, ε and ο, an ι that is read by itself gets two dots (ϊ).

**Marks and forms of a letter:** `accented` puts the mark for stress on Greek words with several vowels, and `finals` has the letters that look different at the end of a word, such as ς. Neither changes the sound. A word has one mark, even if the source gives it two main stresses, as it does for "baseball". η and ι sound the same today, and so do ω and ο; the pack uses η and ω for long vowels, as in ancient Greek, so that all four get practised. Where loanwords have a habit of their own, the pack follows it: "man" is "μαν", although ε is closer, and sh is always σ.

**Rare letters:** some letters hardly ever sound closest, such as щ, ы and ц for English, so a reader would never practise them. With the setting "Favour rare letters", the search takes off what a letter is worth from the cost of using it. A swap is weighed by itself, whatever the length of the word, so it comes in for all words at once: "тс" becomes "ц" in "gets" as well as in "minutes". As the setting rises, one swap comes in after the other. A word that would fall below the minimum match is the exception: it gets the spelling of the next lower step that keeps it above. The same words are therefore respelled at any value, and the marks for even shares stay right.

What a letter is worth is worked out by `src/engine/rarity.ts` from the word sample, for every pair of dialect and variant: shares and worth are adjusted to each other until they settle, as otherwise щ would replace nearly every ш. `npm run build:rarity` stores the result in `src/engine/packs/rarity/`, with a file for each variant and a line for each dialect. Each line has a hash of what it was worked out from (`inputs`), with only those sounds that occur in it, so that only what is out of date is worked out again and a new dialect leaves the others alone, and a unit test can tell at once. The popup explains the setting by examples from `src/lang/examples.ts`: a few words chosen by hand, one for each swap. Where fewer than one word in a thousand would change, the file has no values, and the popup leaves out the setting. This is so for Greek: ξ, ψ and θ are rare, but have a sound of their own that no other letter competes for, so they are always used. Letters with exactly the same sound, such as υ next to ι, are no case for this search either: any worth at all would replace every ι at once.

## Known limits

- Text that a page hides by giving it the colour of its background shines through faintly once a script has a colour.
- In lines as low as the font size, on elements that cut off what sticks out, signs above and below the letters of Devanagari, Bengali, Telugu, Thai and others can be cut off.
- Bold words of a page that loads its bold letters as a font of another name look thin where that font lacks the script: the font that steps in is not told to be bold.
- Closed shadow roots are not respelled, nor are those that an element without a hyphen in its name gets after it was read.
- A frame that is running already does not notice when the element around it is marked `translate="no"` later. A frame without an address is respelled if only the page that made it is excluded and not its site, or if it is sandboxed.
- Text that a component shows through a slot does not follow what the component puts around the slot, such as a button or `translate="no"`.
- A page that is made editable as a whole after it was respelled keeps the extension's elements until the first click or focus. If it saves itself before that, they are saved too.
- In a small frame, the bubble can be cut off, as it cannot leave the frame.
- A page that declares its language only after a while cannot be told from one that is being translated: text in other languages is then no longer respelled.
- A page script that reads `Text.data`, `nodeValue` or `innerHTML` of respelled text sees the emptied node or the extension's elements. If it appends to such a node after a pause, only the appended part remains; `insertData()` and `splitText()` throw an error.
- A page that writes to a respelled text node and reads the text around it in the same step sees the old text as well.
- An element that a page replaces with one of exactly the same text loses that text if the page then goes on appending to the same text node.
- Text that a page removes in one step and puts back in a later one disappears for a moment.
- Buttons, menus and links that a page builds from plain elements without a `role` cannot be told from other text, so switching those kinds off does not reach them.
- A page that moves a text node and clones its new parent right away gets an empty clone.
- A framework that takes over server HTML in parts, long after the page has loaded, can find it already respelled and render that part again.
- A word split over two elements stays as it is, and so do links that only a margin keeps apart.
- The bubble needs a pointer; there is no way to reach it by keyboard yet.
- Selecting tens of thousands of words at once takes the browser some tenths of a second.

## Stack

[WXT](https://wxt.dev) builds the Chrome and Firefox packages from one TypeScript source, both on Manifest V3. There is no UI framework, as the popup and the list of excluded sites are short forms. The extension asks for the `storage` permission and access to web pages, and sends no requests to any server.
