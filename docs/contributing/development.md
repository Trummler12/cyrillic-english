# Development

Needs Node 22.18 or newer. With [Volta](https://volta.sh) the version from `package.json` is used inside this folder only.

```
npm ci
npm run dev            # Chrome with live reload
npm run dev:firefox
```

To load a build by hand: `npm run build`, then "Load unpacked" in `chrome://extensions` with the folder `.output/chrome-mv3`. For Firefox: `npm run build:firefox`, then "Load Temporary Add-on" in `about:debugging` with `.output/firefox-mv3/manifest.json`.

## Checks

```
npm run typecheck
npm test
npx playwright install chromium firefox   # once
npm run build && npm run build:firefox && npm run test:e2e
```

The clipboard test only runs in CI, because it would overwrite the clipboard of the machine.
