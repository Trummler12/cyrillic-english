# Texts for the browser stores

To be copied into the forms of the [Chrome Web Store](https://chrome.google.com/webstore/devconsole) and [Firefox Add-ons](https://addons.mozilla.org/developers/). The short description comes from the extension itself (`extDescription` in `public/_locales/`).

## Description

```text
Cyrillic English (Сирилик Инглиш) is the idea of respelling English words with the letters of the Cyrillic alphabet: "large" becomes "лардж", and "simple" becomes "симпал".

You know the words already, so you can read new letters from the first minute, without lists to memorise. Only words that the script can express closely enough are respelled, so every letter comes with a sound it really stands for. There is hardly an easier way to learn to read Cyrillic.

This extension does that on the websites you visit anyway, and with many more languages and scripts, including local variants such as Ukrainian or Serbian Cyrillic.

It does not teach you Russian or any other language, as the words stay those of the page. But being able to read is a solid foundation: you can make out names, signs and many international words at once, and the letters are no longer in your way when you learn the language itself.

- 18 scripts: Armenian, Bengali, Cyrillic (Russian, Ukrainian, Bulgarian, Serbian and more), Devanagari, Georgian, Greek, Gujarati, Gurmukhi, Hangul, Kana, Kannada, Khmer, Lao, Latin (as spelled in another language), Malayalam, Sinhala, Telugu and Thai
- 25 languages can be respelled, also mixed on one page: English, German, French, Spanish, Italian, Portuguese, Catalan, Dutch, Swedish, Norwegian, Polish, Czech, Slovak, Hungarian, Romanian, Croatian, Finnish, Turkish, Indonesian, Russian, Ukrainian, Bulgarian, Macedonian, Serbian (in Cyrillic letters) and Greek
- Pointing at a word shows the original and its pronunciation
- Words that a script cannot express well stay as they are, and give context to guess from
- A slider for how closely the sounds must match: more words, or closer sounds
- Several scripts at once, each in a colour of its own
- Pages, whole sites, and parts such as headings or menus can be left out
- Ctrl+F finds respelled words by either spelling
- Copying a text still gives the original; the menu of selected text can copy it with the respelled words instead

Everything runs in your browser. No text is sent anywhere, and nothing is collected.

The source code is open, and wrong spellings can be reported there.

The first three screenshots show the article "Tree" from the English Wikipedia (https://en.wikipedia.org/wiki/Tree), respelled by the extension; its text, also as respelled, is under CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/). Photos: "Usamljeni jasen" by menergo, CC BY-SA 3.0 (https://commons.wikimedia.org/wiki/File:Usamljeni_jasen_-_panoramio_(cropped).jpg), and "Larix decidua Aletschwald" by Sciadopitys, CC BY-SA 2.0 (https://commons.wikimedia.org/wiki/File:Larix_decidua_Aletschwald.jpg). This extension is not affiliated with Wikipedia.
```

## What is new

For the release notes of Firefox Add-ons. The Chrome Web Store has no field for them.

```text
Version 1.2.1
- Copying a text no longer shows the original words for a moment, and is much faster on long pages
- What was selected stays selected after copying, also on Wikipedia
- Firefox: all of several selected places are copied, not only the first

Version 1.2.0
- Latin letters as a script, with the spellings of 16 languages: "large" as "lardsch" in German or "larc" in Turkish
- Searching the page with Ctrl+F marks respelled words where they stand, whichever of the two spellings is searched for
- A new entry in the menu of selected text copies it as it is shown, with the respelled words

Version 1.1.0
- Five more languages: Catalan, Swedish, Norwegian, Macedonian and Serbian (in Cyrillic letters)
- Four more kinds of Cyrillic: Belarusian, Tajik, Bashkir and Uzbek
- Three more accents of English: Australian, New Zealand and Scottish
- More accurate vowels in many languages, and more British pronunciations
- Favouring rare letters no longer leads to spelling mistakes
```

## Chrome Web Store: privacy tab

- **Single purpose:** Respells the words of web pages by their sound in other scripts, to practise reading these scripts
- **`contextMenus`:** Adds one entry to the menu of selected text, which copies the text as it is shown, with the respelled words
- **`storage`:** Keeps the settings, such as the chosen languages and scripts and the pages that are left out
- **Host permissions (all sites):** The extension replaces words in the text of the page that is being read, which can be any page. It has to read that text to find the words, and does so on the device only
- **Remote code:** No. All code and all dictionaries are part of the package
- **Data usage:** "Website content", and nothing else. The text of pages never leaves the browser, but the [rules](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq) want data named that is only handled on the device too. The description and the privacy policy say that this is so. All three statements at the end apply
- **Privacy policy:** <https://github.com/Trummler12/cyrillic-english/blob/main/docs/privacy.md>

Category: Education. Language: English; the extension brings its short description and its interface in 21 locales by itself.

## Firefox Add-ons

- **Categories:** Language Support
- **Licence:** MIT for the code. The dictionaries have licences of their own, listed in `dict/LICENSES.txt`
- **Source code:** Yes, `cyrillic-english-<version>-sources.zip` from `npm run zip:firefox`
- **Notes to reviewer:**

> The code is bundled by WXT (Vite). To build it from the sources: Node 24, then "npm ci" and "npm run build:firefox"; the result is in ".output/firefox-mv3". The files in "dict" are word lists with pronunciations (tab-separated text, compressed with gzip), read by the background script with DecompressionStream. The extension makes no requests to any server.
