# Texts for the browser stores

To be copied into the forms of the [Chrome Web Store](https://chrome.google.com/webstore/devconsole) and [Firefox Add-ons](https://addons.mozilla.org/developers/). The short description comes from the extension itself (`extDescription` in `public/_locales/`).

## Description

> Learn to read another script while browsing.
>
> Cyrillic English respells words on web pages by their sound, in a script of your choice: "large" becomes "лардж" in Cyrillic, and "this" becomes "δις" in Greek. As you know the words already, you can guess the letters, and after a while you simply read them.
>
> • 17 scripts: Armenian, Bengali, Cyrillic (Russian, Ukrainian, Bulgarian, Serbian and more), Devanagari, Georgian, Greek, Gujarati, Gurmukhi, Hangul, Kana, Kannada, Khmer, Lao, Malayalam, Sinhala, Telugu and Thai
> • 20 languages can be respelled, also mixed on one page: English, German, French, Spanish, Italian, Portuguese, Dutch, Polish, Czech, Slovak, Hungarian, Romanian, Croatian, Finnish, Turkish, Indonesian, Russian, Ukrainian, Bulgarian and Greek
> • Pointing at a word shows the original and its pronunciation
> • Words that a script cannot express well stay as they are, and give context to guess from
> • A slider for how closely the sounds must match: more words, or closer sounds
> • Several scripts at once, each in a colour of its own
> • Pages, whole sites, and parts such as headings or menus can be left out
> • Copying a text still gives the original
>
> Everything runs in your browser. No text is sent anywhere, and nothing is collected.
>
> The extension practises reading letters, not a language: the words stay those of the page. The source code is open, and wrong spellings can be reported there.

## Chrome Web Store: privacy tab

- **Single purpose:** Respells the words of web pages by their sound in other scripts, to practise reading these scripts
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
