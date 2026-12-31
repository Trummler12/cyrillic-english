# Texts for the browser stores

What goes into the forms of the [Chrome Web Store](https://chrome.google.com/webstore/devconsole) and [Firefox Add-ons](https://addons.mozilla.org/developers/), one block for each field, to be copied as it is.

| Version | State | Texts |
|---|---|---|
| 1.0.0 | submitted on 29 December 2026 | [as submitted](https://github.com/Trummler12/cyrillic-english/blob/4ae0eb4/docs/contributing/store-listing.md) |
| 1.2.2 | current, not submitted | [below](#current-version-122) |
| 1.3.0 | next, being prepared | [below](#next-version-130) |

A change that users notice adds its line to the [changelog](../../CHANGELOG.md) in the same PR, and changes the fields of the next version if need be. Once that version is defined, its texts take the place of the current ones, and a new next version begins.

What differs from 1.0.0, and so has to be changed in the forms with the next upload: the description, the release notes and the privacy policy for Firefox, and the reason for `contextMenus` for Chrome.

## Current version: 1.2.2

### Both stores

**Name** and **summary** come from the package (`name` in `wxt.config.ts` and `extDescription` in `public/_locales/`). Firefox takes them over into its form once, so a change has to be made there as well.

```text
Cyrillic English
```

```text
Respells words on web pages by sound in other scripts, such as Cyrillic, to practise reading them.
```

**Description**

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

What is new in each version: https://github.com/Trummler12/cyrillic-english/blob/main/CHANGELOG.md

The first three screenshots show the article "Tree" from the English Wikipedia (https://en.wikipedia.org/wiki/Tree), respelled by the extension; its text, also as respelled, is under CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/). Photos: "Usamljeni jasen" by menergo, CC BY-SA 3.0 (https://commons.wikimedia.org/wiki/File:Usamljeni_jasen_-_panoramio_(cropped).jpg), and "Larix decidua Aletschwald" by Sciadopitys, CC BY-SA 2.0 (https://commons.wikimedia.org/wiki/File:Larix_decidua_Aletschwald.jpg). This extension is not affiliated with Wikipedia.
```

**Homepage** (Chrome only)

```text
https://github.com/Trummler12/cyrillic-english
```

**Support** page

```text
https://github.com/Trummler12/cyrillic-english/issues
```

**Screenshots**, in this order. Like the other images, they are not part of the repository, but kept by the maintainer (`_untracked/store/`). Only Firefox has a field for the captions.

| File | Caption |
|---|---|
| `1-page.png` | `Pointing at a word shows the original` |
| `2-settings.png` | `Choose how closely the sounds must match` |
| `3-several-scripts.png` | `Several scripts at once, each in its own colour` |
| `4-introduction.png` | `Pick a script and try it right away` |

### Firefox Add-ons

**Release notes.** Taken from the [changelog](../../CHANGELOG.md): every version since the last one that was submitted. Chrome has no such field, so the description links the changelog.

```text
Version 1.2.2
- The button "Rearrange" also puts the languages in another order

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

**Privacy policy.** The same as [privacy.md](../privacy.md), without its table.

```text
The extension collects nothing and sends nothing to anyone. It has no server, no analytics, no advertising and no accounts.

What it reads: To respell words, the extension reads the text of the web pages that are open. This happens on the device only. The dictionaries and scripts are part of the extension, so that no word has to be looked up elsewhere. The text of a page is not stored, and forgotten when the page is closed.

What it stores: The settings (languages, scripts, sliders, colours, and which parts of a page are respelled) are kept in the storage of the browser for synced settings. If syncing is switched on there, the browser carries them over to other devices of the same account, by the service of its maker (such as Google or Mozilla). The list of pages and sites that are left out, and whether the popup explains its settings, stay on this device only.

The settings and the list can be saved to a file on the settings page. Such a file only comes about on request, and lies where it was saved.

None of it is visible to the developer. Removing the extension deletes what is stored on the device.

Permissions: Access to all websites, to read the text of a page and show it respelled; single pages and sites can be left out. Storage, to keep the settings above. Context menus, for one entry in the menu of selected text, which puts that text into the clipboard with the respelled words; the clipboard is never read.

The current version of this policy, with its history: https://github.com/Trummler12/cyrillic-english/blob/main/docs/privacy.md
```

**Notes to reviewers**

```text
The code is bundled by WXT (Vite). To build it from the sources: Node 24, then "npm ci" and "npm run build:firefox"; the result is in ".output/firefox-mv3". The files in "dict" are word lists with pronunciations (tab-separated text, compressed with gzip), read by the background script with DecompressionStream. The extension makes no requests to any server.

No account is needed for testing. Any page with English text will do, such as https://en.wikipedia.org/wiki/Tree
```

**To choose**

- Platform: Firefox, not Firefox for Android, where it was never tested
- Source code: yes, `cyrillic-english-<version>-sources.zip` from `npm run zip:firefox`
- Category: Language Support. Neither experimental nor in need of a payment
- Licence: MIT for the code. The dictionaries have licences of their own, listed in `dict/LICENSES.txt`
- E-mail for support: none, as it would be public

### Chrome Web Store

**Single purpose**

```text
Respells the words of web pages by their sound in other scripts, to practise reading these scripts.
```

**Reason for `contextMenus`**

```text
Adds one entry to the menu of selected text, which copies the text as it is shown, with the respelled words.
```

**Reason for `storage`**

```text
Keeps the settings, such as the chosen languages and scripts and the pages that are left out.
```

**Reason for the host permissions**

```text
The extension replaces words in the text of the page that is being read, which can be any page. It has to read that text to find the words, and does so on the device only.
```

**Privacy policy**

```text
https://github.com/Trummler12/cyrillic-english/blob/main/docs/privacy.md
```

**Test instructions** (optional)

```text
No account is needed. Open any page with English text, such as https://en.wikipedia.org/wiki/Tree: words are respelled in Cyrillic, and pointing at one shows the original. The icon in the toolbar opens the settings.
```

**To choose**

- Category: Education. Language: English; the extension brings its short description and its interface in 21 locales by itself
- Images: `store-icon-128.png` as the icon and `tile-440x280.png` as the small promo tile
- Remote code: no. All code and all dictionaries are part of the package
- Data usage: "Website content", and nothing else. The text of pages never leaves the browser, but the [rules](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq) want data named that is only handled on the device too. The description and the privacy policy say that this is so. All three statements at the end apply
- Distribution: free, public, all regions

## Next version: 1.3.0

Only the fields that change. All others stay as they are above.

**Release notes:** collected in the [changelog](../../CHANGELOG.md).

**Description.** The lines that will change, once there are more languages or scripts:

```text
- 18 scripts: Armenian, Bengali, Cyrillic (Russian, Ukrainian, Bulgarian, Serbian and more), Devanagari, Georgian, Greek, Gujarati, Gurmukhi, Hangul, Kana, Kannada, Khmer, Lao, Latin (as spelled in another language), Malayalam, Sinhala, Telugu and Thai
- 25 languages can be respelled, also mixed on one page: English, German, French, Spanish, Italian, Portuguese, Catalan, Dutch, Swedish, Norwegian, Polish, Czech, Slovak, Hungarian, Romanian, Croatian, Finnish, Turkish, Indonesian, Russian, Ukrainian, Bulgarian, Macedonian, Serbian (in Cyrillic letters) and Greek
```
