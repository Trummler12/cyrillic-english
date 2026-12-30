import { browser } from 'wxt/browser';
import { DEFAULT_PARTS, scopeOf } from '../../src/dom/parts.ts';
import { Respeller } from '../../src/dom/respeller.ts';
import { Tooltip } from '../../src/dom/tooltip.ts';
import { createLetterStore } from '../../src/engine/letters.ts';
import { loadSpelling, wantedOf } from '../../src/engine/wanted.ts';
import { defaultLanguages, known, newScript, type Script, type ScriptChoice, SCRIPTS, startsPaired } from '../../src/shared/catalog.ts';
import { SHOWN_FIRST, TINT_IN_SAME_LETTERS } from '../../src/shared/config.ts';
import type { LettersRequest, LookupRequest, Pronunciations } from '../../src/shared/messages.ts';
import { examplePage } from '../../src/shared/example-pages.ts';
import { OWN_SCRIPT_NAMES } from '../../src/shared/own-names.ts';
import { loadSettings, onSettingsChanged, saveSettings, type Settings } from '../../src/shared/settings.ts';
import { byId, localize, translate } from '../../src/ui/dom.ts';
import { make } from '../../src/ui/make.ts';
import { scriptName, variantName } from '../../src/ui/names.ts';
import { scriptColors } from '../../src/ui/script-colors.ts';
import { huesOf, looksLikePage } from '../../src/ui/tint-settings.ts';
import { unfold } from '../../src/ui/unfold.ts';

localize();
const sample = byId('sample');
const settings = await loadSettings();
let { matches } = settings;
// The texts are in English where the language of the browser is not on offer.
const [own] = defaultLanguages(browser.i18n.getUILanguage());
const english = defaultLanguages('en').at(-1)!;
const ENGLISH_SAMPLE = 'The best way to learn new letters is to read them every day, in a language you already know.';

const lettersOf = createLetterStore((variant, dialect) => browser.runtime.sendMessage({ type: 'letters', variant, dialect } satisfies LettersRequest));
const scope = scopeOf(DEFAULT_PARTS);
new Tooltip(document, true);
let respeller: Respeller | undefined;
let latest = 0;

const showTint = ({ id, tint }: ScriptChoice): void => respeller?.setTints(new Map(tint ? [[id, tint]] : []));

/** Respells the sample as the script would respell it on any page. */
async function respell(script: ScriptChoice): Promise<void> {
  const turn = ++latest;
  // A text that is in this script already would stay as it is.
  const language = startsPaired(own!.id, script) ? own! : english;
  const wanted = wantedOf({ languages: [{ ...language, on: true }], scripts: [{ ...script, on: true }], matches, pairs: {} });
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
    findable: !import.meta.env.FIREFOX,
    lookup: async (id, words) => {
      const found: Pronunciations | null = await browser.runtime.sendMessage({ type: 'lookup', dialect: wanted.dialects.get(id)!, words } satisfies LookupRequest);
      if (!found) throw new Error('The dictionary did not load');
      return found;
    },
  });
  showTint(script);
  await respeller.start();
}

/** What was set for each script that was picked here, so that trying another one loses nothing. */
const tried = new Map<string, ScriptChoice>();
let current = known(settings.scripts, SCRIPTS)[0] ?? newScript('cyrillic');
let saving: Promise<void> = Promise.resolve();

function save(): void {
  saving = saveSettings({ scripts: [current] }).then(() => {
    byId('unsaved').textContent = '';
  }, (error) => {
    console.warn('Cyrillic English: saving failed', error);
    byId('unsaved').textContent = translate('unsavedList');
  });
}

const variants = byId<HTMLSelectElement>('variant');
variants.addEventListener('change', () => {
  current.variant = variants.value as ScriptChoice['variant'];
  save();
  void show(current);
});

/** Shows a script in the sample, and its settings around it. */
function show(script: ScriptChoice): Promise<void> {
  current = script;
  tried.set(script.id, script);
  const name = scriptName(script.id);
  const offered = SCRIPTS[script.id]!;
  byId('script-name').textContent = offered.length > 1 ? `${name}:` : name;
  variants.hidden = offered.length < 2;
  variants.ariaLabel = translate('variantOf', name);
  variants.replaceChildren(...offered.map((variant) => make('option', { value: variant, textContent: variantName(variant) })));
  variants.value = script.variant;
  byId('colors').replaceChildren(scriptColors(script, huesOf([script])[0]!, () => {
    save();
    showTint(script);
  }));
  return respell(script);
}

/** Words in the same letters as the page need a colour to be noticed. */
function firstTry(id: string): ScriptChoice {
  const script = newScript(id, browser.i18n.getUILanguage());
  return looksLikePage(script, [own!, english]) ? { ...script, tint: { hue: huesOf([script])[0]!, strength: TINT_IN_SAME_LETTERS } } : script;
}

const radios = new Map<string, HTMLInputElement>();
function option(id: string): HTMLElement {
  const radio = make('input', { type: 'radio', name: 'script', value: id });
  radios.set(id, radio);
  radio.addEventListener('change', () => {
    const shown = show({ ...(tried.get(id) ?? firstTry(id)), on: true });
    save();
    void shown;
  });
  const name = scriptName(id);
  const { text, lang } = OWN_SCRIPT_NAMES[id as Script];
  return make('label', {}, radio, make('span', { textContent: name }), make('span', { className: 'own', lang, textContent: text === name ? '' : text }));
}
const isFirst = (id: string): boolean => (SHOWN_FIRST as readonly string[]).includes(id);
byId('first-scripts').append(...SHOWN_FIRST.map(option));
byId('other-scripts').append(...Object.keys(SCRIPTS).filter((id) => !isFirst(id)).sort((a, b) => scriptName(a).localeCompare(scriptName(b))).map(option));

const moreButton = byId<HTMLButtonElement>('more-scripts');
const showOthers = unfold(moreButton, byId('other-scripts'));
const nameMore = (): void => {
  moreButton.textContent = translate(byId('other-scripts').hidden ? 'showMore' : 'showLess');
};
moreButton.addEventListener('click', nameMore);
unfold(byId<HTMLButtonElement>('colors-button'), byId('colors'));

/** Several scripts come from another device, or from the popup while this page is open. One click here would throw them away. */
function offer({ scripts }: Settings): void {
  byId('pick').hidden = scripts.length > 1;
  const [only] = known(scripts, SCRIPTS);
  byId('tools').hidden = byId('colors-button').hidden = scripts.length !== 1 || !only;
  if (byId('tools').hidden) byId('colors').hidden = true;
  else byId('colors').hidden = byId('colors-button').getAttribute('aria-expanded') !== 'true';
  for (const [id, radio] of radios) radio.checked = scripts.length === 1 && only?.id === id && only.on;
}
offer(settings);
if (settings.scripts.length === 1 && !isFirst(current.id)) showOthers(true);
nameMore();

/** The browser may hand back the fields in another order than they were stored in. */
const textOf = (script: ScriptChoice): string => JSON.stringify(script, ['id', 'on', 'variant', 'rare', 'tint', 'hue', 'strength']);

onSettingsChanged(async () => {
  // A change made here is newer than what is stored until then.
  const own = saving;
  await own;
  const stored = await loadSettings();
  if (own !== saving) return;
  offer(stored);
  const moved = JSON.stringify(stored.matches) !== JSON.stringify(matches);
  matches = stored.matches;
  const [only] = known(stored.scripts, SCRIPTS);
  if (stored.scripts.length === 1 && only && textOf(only) !== textOf(current)) await show(only);
  // Only the sample, so that a slider in use stays in place.
  else if (moved) await respell(current);
});
byId<HTMLAnchorElement>('try').href = examplePage(own!.id);
await show(current);
