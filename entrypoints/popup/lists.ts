import { browser } from 'wxt/browser';
import { BONUSES, PACKS } from '../../src/engine/packs/index.ts';
import { rareExamples } from '../../src/engine/rarity.ts';
import {
  isPaired, known, type Language, type LanguageChoice, LANGUAGES, lookalikeOf, matchOf, newLanguage, newScript, type Script, type ScriptChoice, SCRIPTS, startsPaired, withPair,
} from '../../src/shared/catalog.ts';
import { SUGGESTED_TINT } from '../../src/shared/config.ts';
import { OWN_LANGUAGE_NAMES, OWN_SCRIPT_NAMES } from '../../src/shared/own-names.ts';
import type { Settings } from '../../src/shared/settings.ts';
import { showChoices } from '../../src/ui/choices.ts';
import { byId, translate } from '../../src/ui/dom.ts';
import { matchSettings } from '../../src/ui/match-settings.ts';
import { placeAbove } from '../../src/ui/place.ts';
import { rareSettings } from '../../src/ui/rare-settings.ts';
import { huesOf, tintSettings } from '../../src/ui/tint-settings.ts';
import { estimate, exampleWordsOf, spellerOf } from './samples.ts';
import { limited, save } from './saving.ts';

const variantName = (variant: string): string => translate(`variant_${variant.replaceAll('-', '_')}`);
const texts = {
  more: translate('showMore'),
  less: translate('showLess'),
  remove: (name: string) => translate('removeChoice', name),
  variantOf: (name: string) => translate('variantOf', name),
};

const languageName = (id: string): string => translate(`language_${id}`);
const scriptName = (id: string): string => translate(`script_${id}`);

/** The lists of languages and scripts, with the settings of each script. */
export function showLists(settings: Settings): void {
  let { languages, scripts, pairs } = settings;

  /** Tells when languages and scripts are switched on, but every language is left out of all these scripts. */
  function showNoPair(): void {
    const wanted = known(languages, LANGUAGES).filter(({ on }) => on);
    const used = known(scripts, SCRIPTS).filter(({ on }) => on);
    const isMissing = wanted.length > 0 && used.length > 0 && !wanted.some(({ id }) => used.some((script) => isPaired(pairs, id, script.id)));
    byId('no-pair').textContent = isMissing ? translate('noPair') : '';
  }
  showNoPair();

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

  /** The languages in use that have letters to favour in a script, among those that `isWanted` lets through. */
  function rareLanguages({ variant }: ScriptChoice, isWanted: (language: LanguageChoice) => boolean = () => true): LanguageChoice[] {
    const all = known(languages, LANGUAGES).filter(isWanted);
    const on = all.filter((language) => language.on);
    return (on.length > 0 ? on : all).filter((language) => Object.keys(BONUSES[variant][language.variant]).length > 0);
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
    more: (script) => (rareLanguages(script).length > 0 ? rareSettings(script, {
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
        const possible = rareLanguages(script, ({ id }) => isPaired(pairs, id, script.id));
        // Few swaps come in at the same strength for all languages, so another one may have an example already.
        for (const language of possible) {
          const found = rareExamples(await exampleWordsOf(language), spellerOf(script.variant, language.variant), {
            bonuses: BONUSES[script.variant][language.variant],
            strength,
            minMatch: matchOf(matches, language.variant, script.variant),
          });
          if (found.length > 0) return found;
        }
        return possible.length > 0 ? [] : null;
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
    hidesSingle: true,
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
    placeAbove: (added) => placeAbove(added, {
      languages: known(languages, LANGUAGES),
      scripts: known(scripts, SCRIPTS),
      estimate,
      minOf: (language, script) => match.minOf(language, script),
      isPaired: (language, script) => isPaired(pairs, language.id, script.id),
    }),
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
}
