/**
 * Words that show in the popup what favouring rare letters does, by language. One for each
 * swap is enough, chosen by hand: common, short, and with no more than one swap if possible.
 */
export const EXAMPLE_WORDS: Readonly<Record<string, readonly string[]>> = {
  en: ['city', 'she', 'make', 'lights', 'media', 'shirt'],
  de: ['nicht', 'jetzt', 'schiff', 'hier', 'neue', 'sehen', 'familie', 'station', 'radio'],
  it: ['succede', 'miei', 'sia', 'bagno', 'figlia', 'mia', 'stiamo'],
  es: ['mucho', 'iglesia', 'medio', 'muy', 'mayor', 'ella', 'lleva', 'señor'],
  fr: ['pays', 'lien', 'mes', 'fille', 'bonjour', 'bien'],
  pt: ['reunião', 'venha', 'até', 'tio', 'melhor', 'bom'],
  nl: ['rechts', 'miljoen', 'jullie', 'goed', 'huis', 'water'],
  pl: ['powiesz', 'miłość', 'jej', 'rzeka', 'dzień', 'książka'],
  cs: ['rodině', 'těší', 'město', 'řeka', 'dobrý', 'člověk'],
  hu: ['gyerek', 'könyv', 'magyar', 'szép', 'város', 'köszönöm'],
  ru: ['помню', 'хорошо', 'человек', 'город', 'женщина', 'время'],
  uk: ['подивися', 'моя', 'має', 'цього', 'днів', 'місто'],
  el: ['φεύγεις', 'έτσι', 'πόδια', 'πήγε', 'χέρια', 'παιδί'],
  fi: ['etsin', 'tietoja', 'hei', 'katso', 'kissa', 'sauna'],
  tr: ['oluyor', 'ışık', 'oyun', 'diye', 'doğru', 'güzel'],
  bg: ['решение', 'пътя', 'пия', 'видя', 'моя', 'здравей'],
  ro: ['linia', 'fie', 'fiu', 'cel', 'viață', 'ceai'],
  sk: ['mene', 'môj', 'majú', 'káva', 'dobrý', 'ľudia'],
  hr: ['smijemo', 'negdje', 'bio', 'koju', 'iako', 'naših'],
  id: ['ketahui', 'cahaya', 'kejadian', 'ide', 'ayo', 'cepat'],
};
