import { type Dialect, type Language, languageOf, type ScriptVariant } from '../../shared/catalog.ts';
import type { Grapheme, ScriptPack } from '../script-pack.ts';
// The imports of a script stay together, so that branches which add different ones are easy to merge.
import { armenianEastern } from './armenian-eastern.ts';
import armenianEasternRarity from './rarity/armenian-eastern.json' with { type: 'json' };
import { bengaliStandard } from './bengali-standard.ts';
import bengaliStandardRarity from './rarity/bengali-standard.json' with { type: 'json' };
import { cyrillicBashkir } from './cyrillic-bashkir.ts';
import cyrillicBashkirRarity from './rarity/cyrillic-bashkir.json' with { type: 'json' };
import { cyrillicBelarusian } from './cyrillic-belarusian.ts';
import cyrillicBelarusianRarity from './rarity/cyrillic-belarusian.json' with { type: 'json' };
import { cyrillicBulgarian } from './cyrillic-bulgarian.ts';
import cyrillicBulgarianRarity from './rarity/cyrillic-bulgarian.json' with { type: 'json' };
import { cyrillicKazakh } from './cyrillic-kazakh.ts';
import cyrillicKazakhRarity from './rarity/cyrillic-kazakh.json' with { type: 'json' };
import { cyrillicKyrgyz } from './cyrillic-kyrgyz.ts';
import cyrillicKyrgyzRarity from './rarity/cyrillic-kyrgyz.json' with { type: 'json' };
import { cyrillicMacedonian } from './cyrillic-macedonian.ts';
import cyrillicMacedonianRarity from './rarity/cyrillic-macedonian.json' with { type: 'json' };
import { cyrillicMongolian } from './cyrillic-mongolian.ts';
import cyrillicMongolianRarity from './rarity/cyrillic-mongolian.json' with { type: 'json' };
import { cyrillicRussian } from './cyrillic-russian.ts';
import cyrillicRussianRarity from './rarity/cyrillic-russian.json' with { type: 'json' };
import { cyrillicSerbian } from './cyrillic-serbian.ts';
import cyrillicSerbianRarity from './rarity/cyrillic-serbian.json' with { type: 'json' };
import { cyrillicTajik } from './cyrillic-tajik.ts';
import cyrillicTajikRarity from './rarity/cyrillic-tajik.json' with { type: 'json' };
import { cyrillicUkrainian } from './cyrillic-ukrainian.ts';
import cyrillicUkrainianRarity from './rarity/cyrillic-ukrainian.json' with { type: 'json' };
import { cyrillicUzbek } from './cyrillic-uzbek.ts';
import cyrillicUzbekRarity from './rarity/cyrillic-uzbek.json' with { type: 'json' };
import { devanagariHindi } from './devanagari-hindi.ts';
import devanagariHindiRarity from './rarity/devanagari-hindi.json' with { type: 'json' };
import { georgianMkhedruli } from './georgian-mkhedruli.ts';
import georgianMkhedruliRarity from './rarity/georgian-mkhedruli.json' with { type: 'json' };
import { greekModern } from './greek-modern.ts';
import greekModernRarity from './rarity/greek-modern.json' with { type: 'json' };
import { gujaratiStandard } from './gujarati-standard.ts';
import gujaratiStandardRarity from './rarity/gujarati-standard.json' with { type: 'json' };
import { gurmukhiStandard } from './gurmukhi-standard.ts';
import gurmukhiStandardRarity from './rarity/gurmukhi-standard.json' with { type: 'json' };
import { hangulKorean } from './hangul.ts';
import hangulKoreanRarity from './rarity/hangul-korean.json' with { type: 'json' };
import { kanaHiragana, kanaKatakana } from './kana.ts';
import kanaHiraganaRarity from './rarity/kana-hiragana.json' with { type: 'json' };
import kanaKatakanaRarity from './rarity/kana-katakana.json' with { type: 'json' };
import { kannadaStandard } from './kannada-standard.ts';
import kannadaStandardRarity from './rarity/kannada-standard.json' with { type: 'json' };
import { khmerStandard } from './khmer-standard.ts';
import khmerStandardRarity from './rarity/khmer-standard.json' with { type: 'json' };
import { laoStandard } from './lao-standard.ts';
import laoStandardRarity from './rarity/lao-standard.json' with { type: 'json' };
import { latinCroatian } from './latin-croatian.ts';
import latinCroatianRarity from './rarity/latin-croatian.json' with { type: 'json' };
import { latinCzech } from './latin-czech.ts';
import latinCzechRarity from './rarity/latin-czech.json' with { type: 'json' };
import { latinDutch } from './latin-dutch.ts';
import latinDutchRarity from './rarity/latin-dutch.json' with { type: 'json' };
import { latinFinnish } from './latin-finnish.ts';
import latinFinnishRarity from './rarity/latin-finnish.json' with { type: 'json' };
import { latinFrench } from './latin-french.ts';
import latinFrenchRarity from './rarity/latin-french.json' with { type: 'json' };
import { latinGerman } from './latin-german.ts';
import latinGermanRarity from './rarity/latin-german.json' with { type: 'json' };
import { latinHungarian } from './latin-hungarian.ts';
import latinHungarianRarity from './rarity/latin-hungarian.json' with { type: 'json' };
import { latinIndonesian } from './latin-indonesian.ts';
import latinIndonesianRarity from './rarity/latin-indonesian.json' with { type: 'json' };
import { latinItalian } from './latin-italian.ts';
import latinItalianRarity from './rarity/latin-italian.json' with { type: 'json' };
import { latinPolish } from './latin-polish.ts';
import latinPolishRarity from './rarity/latin-polish.json' with { type: 'json' };
import { latinPortuguese } from './latin-portuguese.ts';
import latinPortugueseRarity from './rarity/latin-portuguese.json' with { type: 'json' };
import { latinRomanian } from './latin-romanian.ts';
import latinRomanianRarity from './rarity/latin-romanian.json' with { type: 'json' };
import { latinSlovak } from './latin-slovak.ts';
import latinSlovakRarity from './rarity/latin-slovak.json' with { type: 'json' };
import { latinSpanish } from './latin-spanish.ts';
import latinSpanishRarity from './rarity/latin-spanish.json' with { type: 'json' };
import { latinSwedish } from './latin-swedish.ts';
import latinSwedishRarity from './rarity/latin-swedish.json' with { type: 'json' };
import { latinTurkish } from './latin-turkish.ts';
import latinTurkishRarity from './rarity/latin-turkish.json' with { type: 'json' };
import { malayalamStandard } from './malayalam-standard.ts';
import malayalamStandardRarity from './rarity/malayalam-standard.json' with { type: 'json' };
import { sinhalaStandard } from './sinhala-standard.ts';
import sinhalaStandardRarity from './rarity/sinhala-standard.json' with { type: 'json' };
import { teluguStandard } from './telugu-standard.ts';
import teluguStandardRarity from './rarity/telugu-standard.json' with { type: 'json' };
import { thaiStandard } from './thai-standard.ts';
import thaiStandardRarity from './rarity/thai-standard.json' with { type: 'json' };

export const PACKS: Record<ScriptVariant, ScriptPack> = {
  'armenian-eastern': armenianEastern,
  'bengali-standard': bengaliStandard,
  'cyrillic-bashkir': cyrillicBashkir,
  'cyrillic-belarusian': cyrillicBelarusian,
  'cyrillic-bulgarian': cyrillicBulgarian,
  'cyrillic-kazakh': cyrillicKazakh,
  'cyrillic-kyrgyz': cyrillicKyrgyz,
  'cyrillic-macedonian': cyrillicMacedonian,
  'cyrillic-mongolian': cyrillicMongolian,
  'cyrillic-russian': cyrillicRussian,
  'cyrillic-serbian': cyrillicSerbian,
  'cyrillic-tajik': cyrillicTajik,
  'cyrillic-ukrainian': cyrillicUkrainian,
  'cyrillic-uzbek': cyrillicUzbek,
  'devanagari-hindi': devanagariHindi,
  'georgian-mkhedruli': georgianMkhedruli,
  'greek-modern': greekModern,
  'gujarati-standard': gujaratiStandard,
  'gurmukhi-standard': gurmukhiStandard,
  'hangul-korean': hangulKorean,
  'kana-hiragana': kanaHiragana,
  'kana-katakana': kanaKatakana,
  'kannada-standard': kannadaStandard,
  'khmer-standard': khmerStandard,
  'lao-standard': laoStandard,
  'latin-croatian': latinCroatian,
  'latin-czech': latinCzech,
  'latin-dutch': latinDutch,
  'latin-finnish': latinFinnish,
  'latin-french': latinFrench,
  'latin-german': latinGerman,
  'latin-hungarian': latinHungarian,
  'latin-indonesian': latinIndonesian,
  'latin-italian': latinItalian,
  'latin-polish': latinPolish,
  'latin-portuguese': latinPortuguese,
  'latin-romanian': latinRomanian,
  'latin-slovak': latinSlovak,
  'latin-spanish': latinSpanish,
  'latin-swedish': latinSwedish,
  'latin-turkish': latinTurkish,
  'malayalam-standard': malayalamStandard,
  'sinhala-standard': sinhalaStandard,
  'telugu-standard': teluguStandard,
  'thai-standard': thaiStandard,
};

/** Russian softens every consonant before an e, so that a script without a letter for that loses nothing: "მედვედევ" for "Медведев". */
function softBeforeE({ graphemes }: ScriptPack): Grapheme[] {
  if (graphemes.some(({ sounds, softens }) => softens || /ʲ [eɛ]/.test(sounds))) return [];
  return graphemes.flatMap((one) => (/^(?:[^aeiouɛɔ ]+ )?[eɛ]\u031e?(?: |$)/.test(one.sounds) ? [{ ...one, sounds: one.sounds.replace(/(?=[eɛ])/, 'ʲ ') }] : []));
}

/**
 * The two th sounds as Greek names have them, in scripts without a letter for them: "Димитрис", and "Афины" but "Атина".
 * Those of English are in the packs, as names in English have them.
 */
const GREEK_NAMES: Partial<Record<ScriptVariant, Readonly<Record<string, string>>>> = {
  ...Object.fromEntries((['cyrillic-belarusian', 'cyrillic-kazakh', 'cyrillic-kyrgyz', 'cyrillic-mongolian', 'cyrillic-russian', 'cyrillic-tajik', 'cyrillic-ukrainian'] as const).map((variant) => [variant, { ð: 'd', θ: 'f' }])),
  ...Object.fromEntries((['cyrillic-bulgarian', 'cyrillic-macedonian', 'cyrillic-serbian', 'kana-hiragana', 'kana-katakana', 'latin-croatian', 'latin-czech', 'latin-dutch', 'latin-finnish', 'latin-french', 'latin-german', 'latin-hungarian', 'latin-indonesian', 'latin-italian', 'latin-polish', 'latin-portuguese', 'latin-romanian', 'latin-slovak', 'latin-swedish', 'latin-turkish'] as const).map((variant) => [variant, { ð: 'd', θ: 't' }])),
  'armenian-eastern': { ð: 'd' }, 'georgian-mkhedruli': { ð: 'd' }, 'hangul-korean': { ð: 'd', θ: 't' },
};

const asInNames = (variant: ScriptVariant): Grapheme[] => Object.entries(GREEK_NAMES[variant] ?? {}).flatMap(([sound, like]) => PACKS[variant].graphemes
  .filter(({ sounds }) => sounds.split(' ').includes(like))
  .map((one) => ({ ...one, sounds: one.sounds.split(' ').map((part) => (part === like ? sound : part)).join(' '), penalty: Math.max(one.penalty ?? 0, 0.13) })));

/** The soft k of Swedish as names have it: "Линчёпинг". In other scripts, it is the letter for sh, which it sounds like: "リンシェーピング". */
const SWEDISH_K: Partial<Record<ScriptVariant, string>> = {
  'cyrillic-bashkir': 'ч', 'cyrillic-belarusian': 'ч', 'cyrillic-kazakh': 'ч', 'cyrillic-kyrgyz': 'ч', 'cyrillic-macedonian': 'ч', 'cyrillic-mongolian': 'ч', 'cyrillic-russian': 'ч', 'cyrillic-serbian': 'ћ', 'cyrillic-tajik': 'ч', 'cyrillic-ukrainian': 'ч', 'cyrillic-uzbek': 'ч',
  'armenian-eastern': 'չ', 'georgian-mkhedruli': 'ჩ', 'latin-croatian': 'ć', 'latin-czech': 'č', 'latin-hungarian': 'cs', 'latin-polish': 'ć', 'latin-slovak': 'č', 'latin-turkish': 'ç',
};
const asSoftK = (variant: ScriptVariant): Grapheme[] => PACKS[variant].graphemes.filter(({ text }) => text === SWEDISH_K[variant]).map((one) => ({ ...one, sounds: 'ɕ' }));

/** Accents that scripts treat like another one where it matters to them, as those without an r before a consonant. */
const LIKE: Partial<Record<Dialect, Dialect>> = { 'en-au': 'en-gb', 'en-nz': 'en-gb' };

/** Languages with a single e and a single o. Others tell é from è, or have a third one that is neither. */
const ONE_MID: ReadonlySet<Language> = new Set<Language>(['bg', 'cs', 'el', 'es', 'fi', 'hr', 'id', 'mk', 'pl', 'ro', 'ru', 'sk', 'sr', 'tr', 'uk']);

const used = new Map<string, ScriptPack>();
/** The script as it is used for a dialect. Always the same object for the same letters, so that results can be kept by it. */
export function packFor(variant: ScriptVariant, dialect: Dialect): ScriptPack {
  const pack = PACKS[variant];
  const covers = (list: Grapheme['only']): boolean => [dialect, LIKE[dialect], languageOf(dialect)].some((one) => one && list!.includes(one));
  const wanted = pack.graphemes.map(({ only, except }) => (!only || covers(only)) && !(except && covers(except)));
  const added = [...(pack.additions?.[languageOf(dialect)] ?? []), ...(pack.additions?.[dialect] ?? []), ...(languageOf(dialect) === 'ru' ? softBeforeE(pack) : []), ...(languageOf(dialect) === 'sv' ? asSoftK(variant) : []), ...(languageOf(dialect) === 'el' ? asInNames(variant) : [])];
  const oneMid = ONE_MID.has(languageOf(dialect));
  const distinct = pack.distinct || covers(pack.distinctFor ?? []);
  if (!wanted.includes(false) && !added.length && !oneMid && !distinct === !pack.distinct) return pack;
  const key = `${variant} ${oneMid} ${distinct} ${wanted.map(Number).join('')} ${added.map(({ text, sounds }) => text + sounds).join()}`;
  let result = used.get(key);
  if (!result) used.set(key, (result = { ...pack, ...(oneMid && { oneMid }), ...(distinct && { distinct }), graphemes: [...pack.graphemes.filter((_, i) => wanted[i]), ...added] }));
  return result;
}

type Bonuses = Record<Dialect, Record<string, number>>;
const values = ({ description: _, inputs: __, ...bonuses }: Bonuses & { description: string; inputs: object }): Bonuses => bonuses;
/** What the letters of a script are worth for being rare in a dialect, from scripts/build-rarity.ts. */
export const BONUSES: Record<ScriptVariant, Bonuses> = {
  'armenian-eastern': values(armenianEasternRarity),
  'bengali-standard': values(bengaliStandardRarity),
  'cyrillic-bashkir': values(cyrillicBashkirRarity),
  'cyrillic-belarusian': values(cyrillicBelarusianRarity),
  'cyrillic-bulgarian': values(cyrillicBulgarianRarity),
  'cyrillic-kazakh': values(cyrillicKazakhRarity),
  'cyrillic-kyrgyz': values(cyrillicKyrgyzRarity),
  'cyrillic-macedonian': values(cyrillicMacedonianRarity),
  'cyrillic-mongolian': values(cyrillicMongolianRarity),
  'cyrillic-russian': values(cyrillicRussianRarity),
  'cyrillic-serbian': values(cyrillicSerbianRarity),
  'cyrillic-tajik': values(cyrillicTajikRarity),
  'cyrillic-ukrainian': values(cyrillicUkrainianRarity),
  'cyrillic-uzbek': values(cyrillicUzbekRarity),
  'devanagari-hindi': values(devanagariHindiRarity),
  'georgian-mkhedruli': values(georgianMkhedruliRarity),
  'greek-modern': values(greekModernRarity),
  'gujarati-standard': values(gujaratiStandardRarity),
  'gurmukhi-standard': values(gurmukhiStandardRarity),
  'hangul-korean': values(hangulKoreanRarity),
  'kana-hiragana': values(kanaHiraganaRarity),
  'kana-katakana': values(kanaKatakanaRarity),
  'kannada-standard': values(kannadaStandardRarity),
  'khmer-standard': values(khmerStandardRarity),
  'lao-standard': values(laoStandardRarity),
  'latin-croatian': values(latinCroatianRarity),
  'latin-czech': values(latinCzechRarity),
  'latin-dutch': values(latinDutchRarity),
  'latin-finnish': values(latinFinnishRarity),
  'latin-french': values(latinFrenchRarity),
  'latin-german': values(latinGermanRarity),
  'latin-hungarian': values(latinHungarianRarity),
  'latin-indonesian': values(latinIndonesianRarity),
  'latin-italian': values(latinItalianRarity),
  'latin-polish': values(latinPolishRarity),
  'latin-portuguese': values(latinPortugueseRarity),
  'latin-romanian': values(latinRomanianRarity),
  'latin-slovak': values(latinSlovakRarity),
  'latin-spanish': values(latinSpanishRarity),
  'latin-swedish': values(latinSwedishRarity),
  'latin-turkish': values(latinTurkishRarity),
  'malayalam-standard': values(malayalamStandardRarity),
  'sinhala-standard': values(sinhalaStandardRarity),
  'telugu-standard': values(teluguStandardRarity),
  'thai-standard': values(thaiStandardRarity),
};
