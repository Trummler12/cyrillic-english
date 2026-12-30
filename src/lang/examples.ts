/**
 * Words that show in the popup what favouring rare letters does, by language. One for each
 * swap is enough, chosen by hand: common, short, and with no more than one swap if possible.
 */
export const EXAMPLE_WORDS: Readonly<Record<string, readonly string[]>> = {
  en: ['city', 'she', 'local', 'album', 'lights', 'april', 'nature', 'media', 'shirt'],
  de: ['nicht', 'jetzt', 'schiff', 'hier', 'neue', 'sehen', 'familie', 'station', 'radio', 'passiert', 'gesagt', 'entstand'],
  it: ['succede', 'miei', 'sia', 'bagno', 'figlia', 'mia', 'stiamo', 'niente', 'cui'],
  es: ['mucho', 'iglesia', 'medio', 'muy', 'mayor', 'ella', 'lleva', 'señor', 'país', 'julio'],
  fr: ['pays', 'lien', 'mes', 'fille', 'bonjour', 'bien', 'ici', 'match'],
  pt: ['reunião', 'venha', 'até', 'tio', 'melhor', 'bom', 'família', 'pode', 'muito', 'moderna'],
  nl: ['rechts', 'miljoen', 'jullie', 'goed', 'huis', 'water', 'periode'],
  pl: ['powiesz', 'miłość', 'jej', 'rzeka', 'dzień', 'książka', 'podczas', 'nie', 'również', 'armii', 'internet', 'milionów', 'swoją'],
  cs: ['rodině', 'těší', 'město', 'řeka', 'dobrý', 'člověk', 'pravdu', 'její', 'studia', 'region', 'informace', 'čtyři', 'výšce'],
  hu: ['gyerek', 'könyv', 'magyar', 'szép', 'város', 'köszönöm', 'fiú', 'lehet', 'módszer'],
  ru: ['помню', 'хорошо', 'человек', 'город', 'женщина', 'время', 'моя', 'конечно', 'район', 'театр', 'июля', 'позднее'],
  uk: ['подивися', 'моя', 'має', 'цього', 'днів', 'місто', 'якщо', 'її', 'євро'],
  el: ['φεύγεις', 'έτσι', 'πόδια', 'πήγε', 'χέρια', 'παιδί', 'για', 'είναι', 'γενικά'],
  fi: ['etsin', 'tietoja', 'hei', 'katso', 'kissa', 'sauna', 'paljon', 'sijaitsee'],
  tr: ['oluyor', 'ışık', 'oyun', 'diye', 'doğru', 'güzel', 'çocuk', 'daha', 'kutsal'],
  bg: ['решение', 'пътя', 'пия', 'видя', 'моя', 'здравей', 'върна', 'район', 'материали', 'средства'],
  ro: ['linia', 'fie', 'fiu', 'cel', 'viață', 'ceai', 'era', 'general', 'lui', 'premiul', 'milioane'],
  sk: ['mene', 'môj', 'majú', 'káva', 'dobrý', 'ľudia', 'prepáčte', 'moja', 'seriál', 'existuje', 'taliansky', 'väčšina'],
  hr: ['smijemo', 'negdje', 'bio', 'koju', 'iako', 'naših', 'vidjeti', 'jer', 'ime', 'kojom', 'najčešće', 'radio'],
  id: ['ketahui', 'cahaya', 'kejadian', 'ide', 'ayo', 'cepat'],
  ca: ['ciutats', 'més', 'units', 'maig', 'italià', 'riu', 'energia', 'regió', 'aigua'],
  sv: ['landets', 'medlem', 'johan', 'beslut', 'delvis', 'inom', 'ger'],
  no: ['landets', 'perioden', 'etablert', 'hjem', 'noen', 'bruk', 'medlem'],
  mk: ['живот', 'куќа', 'љубов', 'јазик', 'човек', 'многу', 'земја', 'милион'],
  sr: ['живот', 'кућа', 'љубав', 'језик', 'човек', 'људи', 'земља', 'милион'],
};
