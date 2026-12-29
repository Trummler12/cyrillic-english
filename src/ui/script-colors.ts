import { PACKS } from '../engine/packs/index.ts';
import type { ScriptChoice } from '../shared/catalog.ts';
import { translate } from './dom.ts';
import { scriptName } from './names.ts';
import { tintSettings } from './tint-settings.ts';

/** The colour settings of a script, with some of its letters. The hue is a suggestion, for when none is chosen yet. */
export function scriptColors(script: ScriptChoice, hue: number, save: () => void): HTMLElement {
  const { example, graphemes } = PACKS[script.variant];
  return tintSettings(script, hue, {
    name: scriptName(script.id),
    example: example ?? [...new Set(graphemes.flatMap(({ text }) => text.match(/[\p{Ll}\p{Lo}]/gu) ?? []))].slice(0, 3).join(''),
    texts: {
      hue: translate('hue'),
      strength: translate('strength'),
      help: translate('helpColors'),
      label: (setting, name) => translate('settingOf', [setting, name]),
    },
    save,
  });
}
