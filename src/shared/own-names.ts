import type { Language, Script } from './catalog.ts';

export interface OwnName {
  text: string;
  /** The language it is written in, by which browsers pick a font and screen readers a voice. */
  lang: string;
}

// The names follow the Unicode locale data (CLDR), with a capital first letter. Greek has the more usual "Ελληνικά"
// instead of "Ελληνικό". They stand for those who know a script by its looks only.
export const OWN_LANGUAGE_NAMES: Record<Language, OwnName> = {
  en: { text: 'English', lang: 'en' },
  de: { text: 'Deutsch', lang: 'de' },
  it: { text: 'Italiano', lang: 'it' },
  es: { text: 'Español', lang: 'es' },
  fr: { text: 'Français', lang: 'fr' },
  pt: { text: 'Português', lang: 'pt' },
  nl: { text: 'Nederlands', lang: 'nl' },
  pl: { text: 'Polski', lang: 'pl' },
  cs: { text: 'Čeština', lang: 'cs' },
  hu: { text: 'Magyar', lang: 'hu' },
  ru: { text: 'Русский', lang: 'ru' },
  uk: { text: 'Українська', lang: 'uk' },
  el: { text: 'Ελληνικά', lang: 'el' },
  fi: { text: 'Suomi', lang: 'fi' },
  tr: { text: 'Türkçe', lang: 'tr' },
  bg: { text: 'Български', lang: 'bg' },
  ro: { text: 'Română', lang: 'ro' },
  sk: { text: 'Slovenčina', lang: 'sk' },
  hr: { text: 'Hrvatski', lang: 'hr' },
  id: { text: 'Indonesia', lang: 'id' },
  ca: { text: 'Català', lang: 'ca' },
  sv: { text: 'Svenska', lang: 'sv' },
  no: { text: 'Norsk', lang: 'no' },
  mk: { text: 'Македонски', lang: 'mk' },
  sr: { text: 'Српски', lang: 'sr' },
};

export const OWN_SCRIPT_NAMES: Record<Script, OwnName> = {
  armenian: { text: 'Հայկական', lang: 'hy' },
  bengali: { text: 'বাংলা', lang: 'bn' },
  cyrillic: { text: 'Кириллица', lang: 'ru' },
  devanagari: { text: 'देवनागरी', lang: 'hi' },
  georgian: { text: 'ქართული', lang: 'ka' },
  greek: { text: 'Ελληνικά', lang: 'el' },
  gujarati: { text: 'ગુજરાતી', lang: 'gu' },
  gurmukhi: { text: 'ਗੁਰਮੁਖੀ', lang: 'pa' },
  hangul: { text: '한글', lang: 'ko' },
  // The usual name, 仮名, is not written in kana. This one shows both kinds.
  kana: { text: 'かな・カナ', lang: 'ja' },
  kannada: { text: 'ಕನ್ನಡ', lang: 'kn' },
  khmer: { text: 'ខ្មែរ', lang: 'km' },
  lao: { text: 'ລາວ', lang: 'lo' },
  latin: { text: 'Latina', lang: 'la' },
  malayalam: { text: 'മലയാളം', lang: 'ml' },
  sinhala: { text: 'සිංහල', lang: 'si' },
  telugu: { text: 'తెలుగు', lang: 'te' },
  thai: { text: 'ไทย', lang: 'th' },
};
