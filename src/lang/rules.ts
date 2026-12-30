import type { Language } from '../shared/catalog.ts';
import { german } from './de/index.ts';
import type { Dictionary } from './dictionary.ts';
import { english } from './en/index.ts';
import { italian } from './it/index.ts';
import { spanish } from './es/index.ts';
import { french } from './fr/index.ts';
import { portuguese } from './pt/index.ts';
import { dutch } from './nl/index.ts';
import { polish } from './pl/index.ts';
import { czech } from './cs/index.ts';
import { hungarian } from './hu/index.ts';
import { russian } from './ru/index.ts';
import { ukrainian } from './uk/index.ts';
import { greek } from './el/index.ts';
import { finnish } from './fi/index.ts';
import { turkish } from './tr/index.ts';
import { bulgarian } from './bg/index.ts';
import { romanian } from './ro/index.ts';
import { slovak } from './sk/index.ts';
import { croatian } from './hr/index.ts';
import { indonesian } from './id/index.ts';
import { catalan } from './ca/index.ts';
import { swedish } from './sv/index.ts';
import { norwegian } from './no/index.ts';
import { macedonian } from './mk/index.ts';
import { serbian } from './sr/index.ts';
import type { Word } from './words.ts';

/** The sentence around a word; `at` is its index among the words. */
export interface Context {
  sentence: string;
  words: readonly Word[];
  at: number;
}

/** What has to be known of a language besides its dictionary and its function words. */
export interface LanguageRules {
  /** The letters its words are made of, as in a character class. Words with others are left alone. */
  letters: string;
  /** Whether a word is an abbreviation here and read as a longer one, going by the text before and after it. */
  isShortened: (word: Word, before: string, after: string) => boolean;
  /** The sound of "s" after an apostrophe, given the pronunciation before it, if any word can have one: "cat's", "geht's". */
  shortS?: (ipa: string) => string;
  /** The pronunciations of a word that the dictionary lacks, from those of the words it is made of. */
  compound?: (dict: Dictionary, word: string) => string[] | null;
  /** Picks the pronunciation that fits the sentence, or null if that stays open. */
  pickPronunciation: (word: string, variants: readonly string[], context: Context) => string | null;
}

export const RULES: Readonly<Record<Language, LanguageRules>> = {
  en: english,
  de: german,
  it: italian,
  es: spanish,
  fr: french,
  pt: portuguese,
  nl: dutch,
  pl: polish,
  cs: czech,
  hu: hungarian,
  ru: russian,
  uk: ukrainian,
  el: greek,
  fi: finnish,
  tr: turkish,
  bg: bulgarian,
  ro: romanian,
  sk: slovak,
  hr: croatian,
  id: indonesian,
  ca: catalan,
  sv: swedish,
  no: norwegian,
  mk: macedonian,
  sr: serbian,
};
