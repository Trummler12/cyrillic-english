/**
 * Words that show in the popup what favouring rare letters does, by language. One for each
 * swap is enough, chosen by hand: common, short, and with no more than one swap if possible.
 */
export const EXAMPLE_WORDS: Readonly<Record<string, readonly string[]>> = {
  en: ['city', 'she', 'make', 'lights', 'media', 'shirt'],
  de: ['nicht', 'jetzt', 'schiff', 'hier', 'neue', 'sehen', 'familie', 'station', 'radio', 'passiert', 'gesagt'],
  it: ['succede', 'miei', 'sia', 'bagno', 'figlia', 'mia', 'stiamo', 'niente'],
  es: ['mucho', 'iglesia', 'medio', 'muy', 'mayor', 'ella', 'lleva', 'señor'],
  fr: ['pays', 'lien', 'mes', 'fille', 'bonjour', 'bien', 'ici'],
  pt: ['reunião', 'venha', 'até', 'tio', 'melhor', 'bom', 'família', 'pode'],
  nl: ['rechts', 'miljoen', 'jullie', 'goed', 'huis', 'water'],
  pl: ['powiesz', 'miłość', 'jej', 'rzeka', 'dzień', 'książka', 'podczas', 'nie'],
  cs: ['rodině', 'těší', 'město', 'řeka', 'dobrý', 'člověk', 'pravdu'],
  hu: ['gyerek', 'könyv', 'magyar', 'szép', 'város', 'köszönöm', 'fiú', 'lehet'],
  ru: ['помню', 'хорошо', 'человек', 'город', 'женщина', 'время', 'моя', 'конечно'],
  uk: ['подивися', 'моя', 'має', 'цього', 'днів', 'місто', 'якщо'],
  el: ['φεύγεις', 'έτσι', 'πόδια', 'πήγε', 'χέρια', 'παιδί', 'για'],
  fi: ['etsin', 'tietoja', 'hei', 'katso', 'kissa', 'sauna', 'paljon'],
  tr: ['oluyor', 'ışık', 'oyun', 'diye', 'doğru', 'güzel', 'çocuk', 'daha'],
  bg: ['решение', 'пътя', 'пия', 'видя', 'моя', 'здравей', 'върна'],
  ro: ['linia', 'fie', 'fiu', 'cel', 'viață', 'ceai', 'era'],
  sk: ['mene', 'môj', 'majú', 'káva', 'dobrý', 'ľudia', 'prepáčte', 'moja'],
  hr: ['smijemo', 'negdje', 'bio', 'koju', 'iako', 'naših', 'vidjeti', 'jer'],
  id: ['ketahui', 'cahaya', 'kejadian', 'ide', 'ayo', 'cepat'],
};
