# Cyrillic English

A browser extension for learning to read other scripts, such as Cyrillic or Greek: it respells words on web pages by their sound, so the English "large" shows up as "лардж" and "this" as "δις". Words that the script cannot express well stay as they are and give context to guess from.

Seventeen scripts so far: Armenian, Bengali, Cyrillic (as in Russian, Ukrainian, Bulgarian, Serbian, Macedonian, Kazakh, Kyrgyz or Mongolian), Devanagari (Hindi), Georgian, Greek, Gujarati, Gurmukhi (Punjabi), Hangul (Korean), Kana (Japanese), Kannada, Khmer, Lao, Malayalam, Sinhala, Telugu and Thai.

Twenty languages can be respelled: Bulgarian, Croatian, Czech, Dutch, English, Finnish, French, German, Greek, Hungarian, Indonesian, Italian, Polish, Portuguese, Romanian, Russian, Slovak, Spanish, Turkish and Ukrainian. A page can mix them; each sentence is read in its own language.

- Hovering over a respelled word shows the original and its IPA transcription.
- Copying a text, and tools that read pages aloud, still get the original.
- A choice of pronunciation for English (American, British), Spanish (Spain, Latin America) and Portuguese (Brazil, Portugal), and for each script a slider for how closely the sounds must match.
- Letters that the sounds of a language hardly ever call for, such as "щ" and "ц", can be favoured, so that they get practised too.
- Respelled words can take on a slight colour, relative to the colour of the page.
- Headings, links, buttons, menus, form labels, tables and code can each be switched on or off.
- Single pages or whole sites can be left out, with a list to manage them.
- The settings can be saved to a file, loaded from it again, and reset.
- Everything runs in the browser; no text is sent anywhere.
- The popup itself is available in the same twenty languages, with a version of its own for Brazil and for Portugal.

It pairs well with [Read Aloud](https://addons.mozilla.org/firefox/addon/read-aloud/), which speaks the text while the respelled words are read along.

If you like it, you can [support its development on Ko-fi](https://ko-fi.com/trummler).

**Status:** proof of concept, not in the browser stores yet. More scripts are planned. See [development](docs/contributing/development.md) for how to try it.

Further reading: [privacy policy](docs/privacy.md), [architecture](docs/contributing/architecture.md), [pronunciation data](docs/contributing/pronunciation-data.md).

**Licence:** [MIT](LICENSE) for the code. The [dictionaries](public/dict/LICENSES.txt) and [word samples](public/sample/LICENSE.txt) have licences of their own, and the cup in `public/icon/ko-fi.png` belongs to Ko-fi.
