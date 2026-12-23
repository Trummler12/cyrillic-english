# Architecture

## From page text to respelling

1. `src/dom/blocks.ts` collects text nodes and groups them by block, so that a sentence with links or bold words stays one sentence. Code, inputs, editable areas and anything marked `translate="no"` are left out.
2. `src/lang/detect.ts` decides per sentence whether it is English, by counting function words of twelve languages. Undecided sentences, such as headings, follow their neighbours or the declared page language.
3. The background script looks the words up. It holds one dictionary for all tabs.
4. `src/lang/homographs.ts` picks between pronunciations such as "lead" and "lead" by the neighbouring words. If they do not settle it, the word stays in Latin letters: skipping a word is better than teaching a wrong sound.
5. `src/engine/transliterate.ts` finds the letters of the script whose own sounds come closest to the word's IPA, and rates the match. Below the user's minimum the word stays as it is.
6. `src/dom/renderer.ts` shows the result, and `src/dom/respeller.ts` keeps up with changes to the page.

## Display without touching the text

The original word stays in the page at font size 0, and the respelling is a CSS pseudo-element, which is never part of a selection. Copying, screen readers, page scripts and extensions like [Read Aloud](https://addons.mozilla.org/firefox/addon/read-aloud/) therefore get the original.

Two cases need extra care:

- **Rich text copies** carry computed styles, so pasted words would be invisible. The styles are switched off for the moment in which the browser collects the copy.
- **Frameworks** such as React keep references to their text nodes. The page's node is emptied but stays where it was; when the page writes to it or removes it, the respelling follows.

## Matching sounds

English and the script never meet directly; both are described in IPA. The dictionary gives the sounds of an English word, and a script pack in `src/engine/packs/` gives the sounds of each letter or letter group as readers of that script pronounce it. A new script or source language therefore needs no table for each pair.

`src/engine/phonetics.ts` measures how far two sounds are apart, from 0 to 1. Vowels are compared by height, backness and rounding, consonants by place, manner, voicing and hiss. The weights are set by hand and are the place to tune results.

The match of a word is 1 minus the root mean square of its distances. Squaring makes one missing sound count more than several slightly shifted ones, and a short word suffers more than a long one: "the" reaches 71 % because Cyrillic has no th, "large" 90 %.

## Known limits

- Text inside iframes and shadow roots is not respelled.
- A page that calls `normalize()` on a respelled paragraph deletes the emptied text nodes, which cannot be told apart from removing the text. The text then disappears until the page is reloaded.
- A word split over two elements stays as it is.

## Stack

[WXT](https://wxt.dev) builds the Chrome and Firefox packages from one TypeScript source, both on Manifest V3. There is no UI framework, as the popup is a single short form. The extension asks for the `storage` permission and access to web pages, and sends no requests to any server.
