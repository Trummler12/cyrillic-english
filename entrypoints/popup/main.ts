import { browser } from 'wxt/browser';
import { PART_NAMES } from '../../src/dom/parts.ts';
import { matchesOf, parseSample, type Sample } from '../../src/engine/coverage.ts';
import { BONUSES, packFor, PACKS } from '../../src/engine/packs/index.ts';
import { rareExamples } from '../../src/engine/rarity.ts';
import type { ScriptPack } from '../../src/engine/script-pack.ts';
import { cached, createSpeller, createTransliterator, type Speller, type Worth } from '../../src/engine/transliterate.ts';
import { EXAMPLE_WORDS } from '../../src/lang/examples.ts';
import {
  type Dialect, isPaired, known, type Language, type LanguageChoice, LANGUAGES, lookalikeOf, matchOf, newLanguage, newScript, type Script, type ScriptChoice, SCRIPTS, type ScriptVariant,
  startsPaired, withPair,
} from '../../src/shared/catalog.ts';
import { exclusionOf, isSame, pageOf, type Reach, reachOf, siteOf, withExclusion } from '../../src/shared/exclusions.ts';
import type { AddressRequest, LookupRequest, Pronunciations } from '../../src/shared/messages.ts';
import { OWN_LANGUAGE_NAMES, OWN_SCRIPT_NAMES } from '../../src/shared/own-names.ts';
import { changeExcluded, loadHints, loadSettings, saveHints, saveSettings, type Settings } from '../../src/shared/settings.ts';
import { showChoices } from '../../src/ui/choices.ts';
import { byId, localize, translate } from '../../src/ui/dom.ts';
import { make } from '../../src/ui/make.ts';
import { type Estimate, matchSettings } from '../../src/ui/match-settings.ts';
import { rareSettings } from '../../src/ui/rare-settings.ts';
import { SUGGESTED_TINT } from '../../src/shared/config.ts';
import { huesOf, tintSettings } from '../../src/ui/tint-settings.ts';
import { reveal, unfold } from '../../src/ui/unfold.ts';

localize();
const [settings, chosenHints] = await Promise.all([loadSettings(), loadHints()]);

/** Shows whether the last change was stored. Without that, the popup would look as if it had been. */
async function report<T>(saving: Promise<T>, message = translate('unsavedList')): Promise<T | undefined> {
  try {
    const result = await saving;
    // Another change may still wait to be stored.
    if (Object.keys(unsaved).length === 0) byId('unsaved').textContent = '';
    return result;
  } catch (error) {
    console.warn('Cyrillic English: saving failed', error);
    byId('unsaved').textContent = message;
    return undefined;
  }
}

let unsaved: Parameters<typeof saveSettings>[0] = {};
/** What could not be stored goes along with the next change. */
function save(changes: typeof unsaved): void {
  const all = (unsaved = { ...unsaved, ...changes });
  void report(saveSettings(all).then(() => {
    if (unsaved === all) unsaved = {};
  }, (error) => {
    // A later change may have taken this one along already.
    if (Object.keys(unsaved).length > 0) throw error;
  }), translate('unsaved'));
}

const enabled = byId('enabled');
const showEnabled = (): void => {
  enabled.setAttribute('aria-checked', String(settings.enabled));
  byId('enabled-state').textContent = translate(settings.enabled ? 'active' : 'inactive');
  document.body.classList.toggle('inactive', !settings.enabled);
};
showEnabled();
enabled.addEventListener('click', () => {
  settings.enabled = !settings.enabled;
  showEnabled();
  save({ enabled: settings.enabled });
});

const hintsButton = byId('hints');
hintsButton.title = translate('hints');
hintsButton.ariaLabel = hintsButton.title;
const showHints = (on: boolean): void => {
  hintsButton.setAttribute('aria-pressed', String(on));
  document.body.classList.toggle('hints', on);
};
// Tooltips say the same, but only a pointer can bring them up.
showHints(chosenHints ?? !matchMedia('(hover: hover)').matches);
hintsButton.addEventListener('click', () => {
  const on = !document.body.classList.contains('hints');
  showHints(on);
  void report(saveHints(on));
});

const showIpa = byId<HTMLInputElement>('showIpa');
showIpa.checked = settings.showIpa;
showIpa.addEventListener('change', () => save({ showIpa: showIpa.checked }));

const parts = { ...settings.parts };
for (const part of PART_NAMES) {
  const name = translate(`part_${part}`);
  const box = make('input', { type: 'checkbox', id: `part-${part}`, checked: parts[part], ariaLabel: name });
  box.addEventListener('change', () => {
    parts[part] = box.checked;
    save({ parts });
    showPartCount();
  });
  byId('parts').append(make('div', { className: 'choice' }, box, make('span', { textContent: name })));
}
const partsButton = byId<HTMLButtonElement>('parts-button');
function showPartCount(): void {
  const count = PART_NAMES.filter((part) => parts[part]).length;
  partsButton.textContent = translate('partCount', [String(count), String(PART_NAMES.length)]);
  partsButton.ariaLabel = `${translate('parts')}: ${partsButton.textContent}`;
}
showPartCount();
// To the very end of the popup, as nothing comes after this list.
unfold(partsButton, byId('parts-panel'), () => reveal(partsButton, document.body));

const variantName = (variant: string): string => translate(`variant_${variant.replaceAll('-', '_')}`);
const texts = {
  more: translate('showMore'),
  less: translate('showLess'),
  remove: (name: string) => translate('removeChoice', name),
  variantOf: (name: string) => translate('variantOf', name),
};

const languageName = (id: string): string => translate(`language_${id}`);
const scriptName = (id: string): string => translate(`script_${id}`);
let { languages, scripts, pairs } = settings;

/** Tells when languages and scripts are switched on, but every language is left out of all these scripts. */
function showNoPair(): void {
  const wanted = known(languages, LANGUAGES).filter(({ on }) => on);
  const used = known(scripts, SCRIPTS).filter(({ on }) => on);
  const isMissing = wanted.length > 0 && used.length > 0 && !wanted.some(({ id }) => used.some((script) => isPaired(pairs, id, script.id)));
  byId('no-pair').textContent = isMissing ? translate('noPair') : '';
}
showNoPair();

const samples = new Map<Dialect, Promise<Sample>>();
const estimates = new Map<string, Promise<Estimate>>();
/** Words handled in one go. */
const ESTIMATE_STEP = 50;
function sampleOf(dialect: Dialect): Promise<Sample> {
  let sample = samples.get(dialect);
  if (!sample) samples.set(dialect, (sample = fetch(`/sample/${dialect}.tsv`).then((res) => res.text()).then(parseSample)));
  return sample;
}
function estimate({ variant: dialect }: LanguageChoice, { variant }: ScriptChoice): Promise<Estimate> {
  const key = `${dialect}/${variant}`;
  let result = estimates.get(key);
  if (!result) {
    result = sampleOf(dialect).then(async ({ weights, ipa }) => {
      const transliterate = createTransliterator(packFor(variant, dialect));
      const matches: number[] = [];
      while (matches.length < ipa.length) {
        matches.push(...matchesOf({ ipa: ipa.slice(matches.length, matches.length + ESTIMATE_STEP) }, transliterate));
        // Going through all words at once would freeze the popup.
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
      return { weights, matches };
    });
    estimates.set(key, result);
  }
  return result;
}

const spellers = new Map<ScriptPack, Speller>();
function spellerOf(variant: ScriptVariant, dialect: Dialect): Speller {
  const pack = packFor(variant, dialect);
  let speller = spellers.get(pack);
  if (!speller) {
    const create = createSpeller(pack);
    // The examples need the same few spellings again whenever a slider moves.
    const kept = cached((_key, worth: Worth) => cached(create(worth)));
    speller = (worth = {}) => kept(JSON.stringify(worth), worth);
    spellers.set(pack, speller);
  }
  return speller;
}

const exampleWords = new Map<Dialect, Promise<{ word: string; ipa: string }[]>>();
function exampleWordsOf({ id, variant: dialect }: LanguageChoice): Promise<{ word: string; ipa: string }[]> {
  let result = exampleWords.get(dialect);
  if (!result) {
    const words = EXAMPLE_WORDS[id] ?? [];
    result = browser.runtime.sendMessage({ type: 'lookup', dialect, words: [...words] } satisfies LookupRequest)
      .then((found: Pronunciations | null) => words.flatMap((word) => (found?.[word] ? [{ word, ipa: found[word][0]! }] : [])));
    exampleWords.set(dialect, result);
  }
  return result;
}

// An arrow key held down on a slider saves many times in a row.
let changes: Partial<Pick<Settings, 'scripts' | 'matches' | 'pairs'>> = {};
const saveChanges = limited(() => {
  save(changes);
  changes = {};
});

const saveScripts = (): void => {
  changes.scripts = scripts;
  saveChanges();
};

/** The first language in use that has letters to favour in a script, among those that `isWanted` lets through. */
function rareLanguage({ variant }: ScriptChoice, isWanted: (language: LanguageChoice) => boolean = () => true): LanguageChoice | undefined {
  const all = known(languages, LANGUAGES).filter(isWanted);
  const on = all.filter((language) => language.on);
  return (on.length > 0 ? on : all).find((language) => Object.keys(BONUSES[variant][language.variant]).length > 0);
}

const match = matchSettings({
  languages: () => known(languages, LANGUAGES),
  scripts: () => known(scripts, SCRIPTS),
  matches: settings.matches,
  save: (matches) => {
    changes.matches = matches;
    saveChanges();
  },
  estimate,
  pairs: {
    isOn: (language, script) => isPaired(pairs, language.id, script.id),
    startsOn: (language, script) => startsPaired(language.id, script.id),
    save: (language, script, on) => {
      pairs = withPair(pairs, language.id, script.id, on);
      changes.pairs = pairs;
      saveChanges();
      showNoPair();
    },
  },
  // Without a letter to swap in a language in use, the slider would do nothing. It stays for one that is
  // left out of the script, but rests, so that it is there again when the language comes back.
  more: (script) => (rareLanguage(script) ? rareSettings(script, {
    name: scriptName(script.id),
    texts: {
      title: translate('rareLetters'),
      help: translate('helpRare'),
      none: translate('rareNone'),
      unchanged: translate('rareUnchanged'),
      lower: translate('never'),
      higher: translate('often'),
      default: translate('default'),
      label: (name) => translate('settingOf', [translate('rareLetters'), name]),
      example: ({ word, text, closest }) => translate('rareExample', [word, text, closest]),
    },
    examples: async (strength, matches) => {
      const language = rareLanguage(script, ({ id }) => isPaired(pairs, id, script.id));
      if (!language) return null;
      return rareExamples(await exampleWordsOf(language), spellerOf(script.variant, language.variant), {
        bonuses: BONUSES[script.variant][language.variant],
        strength,
        minMatch: matchOf(matches, language.variant, script.variant),
      });
    },
    save: saveScripts,
  }) : null),
  languageName: ({ id, variant }) => (LANGUAGES[id]!.length > 1 ? `${languageName(id)} (${variantName(variant)})` : languageName(id)),
  scriptName,
  texts: {
    button: (name, value) => translate('scriptSettings', [name, value]),
    title: translate('minMatch'),
    helpMarks: translate('helpMarks'),
    lower: translate('moreWords'),
    higher: translate('closerSounds'),
    lowest: (value) => translate('lowestValue', value),
    highest: (value) => translate('highestValue', value),
    default: (value) => `${translate('default')}: ${value}`,
    label: (name) => translate('minMatchOf', name),
    pair: (language, script) => translate('pairOf', [language, script]),
    evenWith: (name) => translate('evenWith', name),
  },
});

showChoices(byId('languages'), {
  entries: languages,
  catalog: LANGUAGES,
  create: (id) => newLanguage(id, browser.i18n.getUILanguage()),
  save: (entries) => {
    languages = entries;
    save({ languages });
    match.update();
    showNoPair();
  },
  nameOf: languageName,
  ownNameOf: (id) => OWN_LANGUAGE_NAMES[id as Language],
  variantName,
  texts: { ...texts, add: translate('addLanguage'), none: translate('noLanguage'), help: translate('helpLanguages') },
});

showChoices(byId('scripts'), {
  entries: scripts,
  catalog: SCRIPTS,
  create: (id) => {
    const added = newScript(id);
    const similar = lookalikeOf(id, scripts.map((script) => script.id));
    // Without a colour, a reader could not tell which of the two a word is in.
    if (similar && !scripts.some((script) => script.id === similar.id && script.tint?.strength)) {
      added.tint = { hue: huesOf([...scripts, added]).at(-1)!, strength: SUGGESTED_TINT };
    }
    return added;
  },
  save: (entries) => {
    scripts = entries;
    saveScripts();
    match.update();
    showNoPair();
  },
  nameOf: scriptName,
  ownNameOf: (id) => OWN_SCRIPT_NAMES[id as Script],
  variantName,
  settings: match.of,
  colors: (script, save) => tintSettings(script, huesOf(scripts)[scripts.indexOf(script)]!, {
    name: scriptName(script.id),
    example: PACKS[script.variant].example ?? [...new Set(PACKS[script.variant].graphemes.flatMap(({ text }) => text.match(/[\p{Ll}\p{Lo}]/gu) ?? []))].slice(0, 3).join(''),
    texts: {
      hue: translate('hue'),
      strength: translate('strength'),
      help: translate('helpColors'),
      label: (setting, name) => translate('settingOf', [setting, name]),
    },
    save,
  }),
  lookalike: lookalikeOf,
  arrange: {
    button: translate('arrange'),
    hint: translate('arrangeHint'),
    up: (name) => translate('moveUp', name),
    down: (name) => translate('moveDown', name),
  },
  texts: {
    ...texts,
    add: translate('addScript'),
    none: translate('noScript'),
    help: translate('helpScripts'),
    colors: translate('colors'),
    looksLike: (name) => translate('looksLike', name),
  },
});

/**
 * Runs at once, and then at most once a second: the browser refuses more than
 * 120 synced writes a minute.
 */
function limited(run: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let waiting = false;
  const next = (): void => {
    clearTimeout(timer);
    timer = undefined;
    if (!waiting) return;
    waiting = false;
    run();
    timer = setTimeout(next, 1000);
  };
  addEventListener('pagehide', next);
  return () => {
    waiting = true;
    if (timer === undefined) next();
  };
}

byId('manage-filters').addEventListener('click', async () => {
  await browser.runtime.openOptionsPage();
  window.close();
});

async function currentAddress(): Promise<URL | null> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) return null;
  // Browser pages and stores run no content script, so nobody answers there.
  const address: string | null = await browser.tabs.sendMessage(tab.id, { type: 'address' } satisfies AddressRequest, { frameId: 0 }).catch(() => null);
  return address ? new URL(address) : null;
}

const address = await currentAddress();
const here = byId<HTMLSelectElement>('here');

function showExcluded(entries: readonly string[], address: URL): void {
  const entry = exclusionOf(entries, address);
  here.value = entry ? reachOf(entry) : '';
  // Something else than what this menu would add: the site above a subdomain, or a page with any query.
  const byOther = entry !== null && !isSame(entry, siteOf(address)) && !isSame(entry, pageOf(address));
  // A change from here would lift that entry, and with it the exclusion of other sites.
  here.disabled = byOther && reachOf(entry) === 'site';
  byId('skipped-by').hidden = !byOther;
  if (byOther) byId('skipped-by').textContent = translate('skippedBy', entry);
}

if (address) {
  showExcluded(settings.excluded, address);
  byId('site').textContent = siteOf(address);
  byId('site').title = siteOf(address);
  byId('filter').hidden = false;
  here.addEventListener('change', async () => {
    const entries = await report(changeExcluded((entries) => withExclusion(entries, address, (here.value || null) as Reach | null)));
    showExcluded(entries ?? (await loadSettings()).excluded, address);
  });
} else {
  byId('not-here').hidden = false;
}
