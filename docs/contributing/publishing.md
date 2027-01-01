# Publishing to the browser stores

Checked against the store documentation in December 2026.

## Chrome Web Store

- A developer account needs a [one-time registration fee](https://developer.chrome.com/docs/webstore/register). New accounts start with [two extension slots](https://developer.chrome.com/blog/cws-review-updates-2026).
- [Review](https://developer.chrome.com/docs/webstore/review-process) usually takes a few days and up to a few weeks. Broad host permissions can make it longer, and this extension needs them: it has to read the text of any page to respell it.
- The [privacy tab](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy) asks for a single-purpose description, a reason for every permission, data-use disclosures and a privacy policy link.
- Minified code is allowed, obfuscated code is not.

## Firefox Add-ons (AMO)

- New extensions must declare [`data_collection_permissions`](https://blog.mozilla.org/addons/2025/10/23/data-collection-consent-changes-for-new-firefox-extensions/) in the manifest; an extension that collects nothing declares `"required": ["none"]`.
- Bundled or minified code has to be submitted together with its [source and build instructions](https://extensionworkshop.com/documentation/publish/source-code-submission/), so the build must be reproducible from the lockfile. `npm run zip:firefox` packs both. It takes along any loose file in the folder of the project, so run it in a fresh clone.
- A new version takes the place of one that still waits for its review, which is then [never published](https://github.com/mozilla/addons-server/blob/master/src/olympia/versions/models.py). Uploading versions in between is of no use.
- The [add-on policies](https://extensionworkshop.com/documentation/publish/add-on-policies/) forbid remote code and unneeded permissions.

## What this means for the code

- Everything ships inside the package: dictionaries, rules, no requests to any server.
- A new permission needs a reason that fits in one sentence. An update that asks for more permissions can disable the extension until the user agrees.
- Page text never leaves the browser. That keeps the privacy policy to a few lines.

## Checked for version 1.2.2

On 31 December 2026, from a fresh clone:

- Mozilla's own check, `npx addons-linter <package>.zip`, finds no errors, also not for the compressed dictionaries. Its one warning is about Firefox for Android, which knows `data_collection_permissions` from version 142 on. Raising the lowest version for it would shut out Firefox 140 ESR
- The package is 29 MB, 7 MB more than for version 1.0.0. Built again from the source archive, it is the same in every file

## Before the first submission

- [ ] Store accounts
- [x] Privacy policy at a public address: [privacy.md](../privacy.md)
- [x] Texts for the forms: [store-listing.md](store-listing.md)
- [x] Icons and screenshots
- [ ] Manual verification in Chrome and Firefox
