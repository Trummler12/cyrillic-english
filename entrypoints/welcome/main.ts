import { browser } from 'wxt/browser';
import { DEFAULT_PARTS, scopeOf } from '../../src/dom/parts.ts';
import { Respeller } from '../../src/dom/respeller.ts';
import { Tooltip } from '../../src/dom/tooltip.ts';
import { createLetterStore } from '../../src/engine/letters.ts';
import { loadSpelling, wantedOf } from '../../src/engine/wanted.ts';
import { defaultLanguages, known, newScript, type Script, SCRIPTS, startsPaired } from '../../src/shared/catalog.ts';
import type { LettersRequest, LookupRequest, Pronunciations } from '../../src/shared/messages.ts';
import { OWN_SCRIPT_NAMES } from '../../src/shared/own-names.ts';
import { loadSettings, onSettingsChanged, saveSettings } from '../../src/shared/settings.ts';
import { byId, localize, translate } from '../../src/ui/dom.ts';
import { make } from '../../src/ui/make.ts';

localize();
const sample = byId('sample');
const settings = await loadSettings();
// The texts are in English where the language of the browser is not on offer.
const [own] = defaultLanguages(browser.i18n.getUILanguage());
const english = defaultLanguages('en').at(-1)!;
const ENGLISH_SAMPLE = 'The best way to learn new letters is to read them every day, a few words at a time.';

const lettersOf = createLetterStore((variant, dialect) => browser.runtime.sendMessage({ type: 'letters', variant, dialect } satisfies LettersRequest));
const scope = scopeOf(DEFAULT_PARTS);
new Tooltip(document, true);
let respeller: Respeller | undefined;
let latest = 0;

/** Respells the sample as the script would respell it on any page. */
async function show(script: string): Promise<void> {
  const turn = ++latest;
  // A text that is in this script already would stay as it is.
  const language = startsPaired(own!.id, script) ? own! : english;
  const wanted = wantedOf({ languages: [{ ...language, on: true }], scripts: [{ ...(settings.scripts.find(({ id }) => id === script) ?? newScript(script)), on: true }], matches: {}, pairs: {} });
  const spell = await loadSpelling(wanted, lettersOf);
  if (turn !== latest) return;
  respeller?.stop();
  sample.lang = language.id;
  sample.textContent = language === own ? translate('welcomeSample') : ENGLISH_SAMPLE;
  respeller = new Respeller(document, {
    languages: [...wanted.dialects.keys()],
    spell,
    scope: { ...scope, skipped: `${scope.skipped}, :not(#sample, #sample *, :has(#sample))` },
    styles: '',
    lookup: async (id, words) => {
      const found: Pronunciations | null = await browser.runtime.sendMessage({ type: 'lookup', dialect: wanted.dialects.get(id)!, words } satisfies LookupRequest);
      if (!found) throw new Error('The dictionary did not load');
      return found;
    },
  });
  await respeller.start();
}

const chosen = known(settings.scripts, SCRIPTS);
const nameOf = (id: string): string => translate(`script_${id}`);
byId('scripts').append(...Object.keys(SCRIPTS).sort((a, b) => nameOf(a).localeCompare(nameOf(b))).map((id) => {
  const radio = make('input', { type: 'radio', name: 'script', value: id, checked: chosen[0]?.id === id });
  radio.addEventListener('change', () => {
    void show(id);
    saveSettings({ scripts: [newScript(id)] }).then(() => {
      byId('unsaved').textContent = '';
    }, (error) => {
      console.warn('Cyrillic English: saving failed', error);
      byId('unsaved').textContent = translate('unsavedList');
    });
  });
  const { text, lang } = OWN_SCRIPT_NAMES[id as Script];
  return make('label', {}, radio, make('span', { textContent: nameOf(id) }), make('span', { className: 'own', lang, textContent: text === nameOf(id) ? '' : text }));
}));
// Several scripts come from another device, or from the popup while this page is open. One click here would throw them away.
const offer = ({ scripts }: typeof settings): void => { byId('pick').hidden = scripts.length > 1; };
onSettingsChanged(() => void loadSettings().then(offer));
offer(settings);
byId<HTMLAnchorElement>('try').href = `https://${own!.id}.wikipedia.org/`;
await show(chosen[0]?.id ?? 'cyrillic');
