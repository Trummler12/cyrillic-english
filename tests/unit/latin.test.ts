import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

it.each([
  ['en-us', 'large down young thing', 'lardž daun jang ting'],
  // Soft consonants have letters of their own, and a j stands between i and a.
  ['it-it', 'famiglia gnocchi italia', 'familja njoki italija'],
  ['hu-hu', 'gyerek', 'đerek'],
  ['pl-pl', 'życie', 'žiće'],
  // Serbian is only written in other letters.
  ['sr-rs', 'београд људи', 'beograd ljudi'],
  // Croatian itself stays as it is, should someone want it respelled.
  ['hr-hr', 'ljubav njegov đak kuća džep', 'ljubav njegov đak kuća džep'],
] as const)('Croatian spelling of %s: %s', (dialect, words, expected) => expect(speakerOf(dialect).spell('latin-croatian', words)).toBe(expected));

it.each([
  ['en-us', 'large jungle down young thing', 'larc cangıl daun yang ting'],
  // Vowels that few other spellings tell apart.
  ['en-us', 'bird letter', 'börd letır'],
  ['de-de', 'schön über', 'şön üba'],
  ['fr-fr', 'rue bonjour', 'rü bonjur'],
  ['it-it', 'italia famiglia', 'italya familya'],
  ['es-es', 'zapato', 'sapato'],
  // A ğ would not be heard.
  ['el-gr', 'γάτα', 'gata'],
  ['tr-tr', 'çocuk güzel ışık italya', 'çocuk güzel ışık italya'],
] as const)('Turkish spelling of %s: %s', (dialect, words, expected) => expect(speakerOf(dialect).spell('latin-turkish', words)).toBe(expected));

it.each([
  ['en-us', 'large down house city bird', 'lardż dałn hałs syti berd'],
  ['fr-fr', 'bonjour vin', 'bążur wę'],
  // An i softens the consonant before a vowel, and an acute anywhere else.
  ['pl-pl', 'dziękuję życie koń książka', 'dzienkuje życie koń ksiąszka'],
  ['it-it', 'gnocchi', 'niokki'],
] as const)('Polish spelling of %s: %s', (dialect, words, expected) => expect(speakerOf(dialect).spell('latin-polish', words)).toBe(expected));

it.each([
  // An y keeps d, t and n hard before an i.
  ['en-us', 'large house city think people', 'lárdž haus sity tynk pípel'],
  ['cs-cz', 'dítě řeka město pět ještě', 'dítě řeka město pět ještě'],
  ['ru-ru', 'день нет', 'děň nět'],
  // Only Czech has a ř. Elsewhere, an r and a ž are two sounds.
  ['fr-fr', 'argent', 'aržan'],
] as const)('Czech spelling of %s: %s', (dialect, words, expected) => expect(speakerOf(dialect).spell('latin-czech', words)).toBe(expected));

it.each([
  ['en-us', 'large house music', 'lárdž haus miuzik'],
  ['sk-sk', 'deti nič piatok stôl ľúbiť', 'deti nič piatok stôl ľúbiť'],
  ['ru-ru', 'день нет', 'deň net'],
] as const)('Slovak spelling of %s: %s', (dialect, words, expected) => expect(speakerOf(dialect).spell('latin-slovak', words)).toBe(expected));

it.each([
  ['en-us', 'large house bird show', 'lárdzs hausz börd sou'],
  // Of the letters that count as one, only the first is written twice.
  ['it-it', 'faccia pizza italia', 'faccsa picca itálja'],
  ['hu-hu', 'magyar szép könyv barát idő mai', 'magyar szép könyv barát idő mai'],
] as const)('Hungarian spelling of %s: %s', (dialect, words, expected) => expect(speakerOf(dialect).spell('latin-hungarian', words)).toBe(expected));

it.each([
  ['en-us', 'large water think young', 'larj woter tink yang'],
  // An i or u ends a syllable, and a y or w begins one.
  ['id-id', 'wilayah awal pulau mungkin', 'wilayah awal pulau mungkin'],
  ['fr-fr', 'garçon', 'garson'],
] as const)('Indonesian spelling of %s: %s', (dialect, words, expected) => expect(speakerOf(dialect).spell('latin-indonesian', words)).toBe(expected));

it.each([
  ['en-us', 'large house show', 'laardž haus šou'],
  ['de-de', 'schön', 'šöön'],
  // Long sounds are written twice.
  ['fi-fi', 'sijaitsee laulaja jääkiekkoilija', 'sijaitsee laulaja jääkiekkoilija'],
] as const)('Finnish spelling of %s: %s', (dialect, words, expected) => expect(speakerOf(dialect).spell('latin-finnish', words)).toBe(expected));

it.each([
  ['en-us', 'house winter question show', 'jaus winter cueschen shou'],
  // A k and a g are spelled differently before an e or i.
  ['fr-fr', 'qui guerre garçon', 'qui guer garson'],
  ['es-es', 'ciudad zapato año agua', 'ciudad zapato año agua'],
  ['es-419', 'zapato', 'sapato'],
] as const)('Spanish spelling of %s: %s', (dialect, words, expected) => expect(speakerOf(dialect).spell('latin-spanish', words)).toBe(expected));

it.each([
  ['en-us', 'jungle question show', 'gianghel questchen sciou'],
  ['fr-fr', 'qui guerre', 'chi gher'],
  ['hr-hr', 'kuća njegov', 'cucia gnegov'],
  ['it-it', 'chiesa famiglia luglio giugno maggio scuola squadra pizza', 'chiesa famiglia luglio giugno maggio scuola squadra pizza'],
] as const)('Italian spelling of %s: %s', (dialect, words, expected) => expect(speakerOf(dialect).spell('latin-italian', words)).toBe(expected));

it.each([
  ['en-us', 'large jungle city letter water people', 'lardsch dschangel sitti letter woter piepel'],
  // An s between vowels is written twice, as it would be voiced. "ei" and "eu" have sounds of their own.
  ['en-us', 'missing house nation night', 'missing haus nejschen nait'],
  ['fr-fr', 'rue bonjour', 'rü bongschur'],
  ['it-it', 'pizza', 'pitza'],
] as const)('German spelling of %s: %s', (dialect, words, expected) => expect(speakerOf(dialect).spell('latin-german', words)).toBe(expected));

it.each([
  // A long vowel is written once where its syllable ends with it.
  ['en-us', 'large city letter nation show people', 'laardzj sittie letter nesjen sjo piepel'],
  ['de-de', 'ich', 'ich'],
  ['nl-nl', 'water huis ijs', 'vater huis ijs'],
] as const)('Dutch spelling of %s: %s', (dialect, words, expected) => expect(speakerOf(dialect).spell('latin-dutch', words)).toBe(expected));

it.each([
  ['en-us', 'large water city house', 'lardj våter sitti haus'],
  ['de-de', 'schön über', 'sjön yba'],
  // The letters for ш and ч are told apart, as in "Chrusjtjov".
  ['ru-ru', 'что школа', 'sjtå sjkålla'],
  ['pl-pl', 'przez', 'psjes'],
] as const)('Swedish spelling of %s: %s', (dialect, words, expected) => expect(speakerOf(dialect).spell('latin-swedish', words)).toBe(expected));

it.each([
  ['en-us', 'house letter jungle show', 'haus letăr giangăl șou'],
  ['fr-fr', 'qui bonjour', 'chi bonjur'],
  ['ro-ro', 'iulie martie funcția', 'iulie martie funcția'],
] as const)('Romanian spelling of %s: %s', (dialect, words, expected) => expect(speakerOf(dialect).spell('latin-romanian', words)).toBe(expected));

it.each([
  // An r is an h at the start in Brazil, where an h is silent.
  ['en-us', 'house show large jungle', 'raus chou lardj djanguel'],
  ['fr-fr', 'qui', 'qui'],
  ['pt-br', 'não quando mãe', 'não quandu mãe'],
] as const)('Portuguese spelling of %s: %s', (dialect, words, expected) => expect(speakerOf(dialect).spell('latin-portuguese', words)).toBe(expected));

it.each([
  // Without a silent e, the last consonant would be silent itself.
  ['en-us', 'large house dog city show winter', 'lardje haousse dogue siti cho ouinnteure'],
  ['es-es', 'niño', 'nigno'],
  ['fr-fr', 'bonjour vin dans qui bien', 'bonjoure vin dan qui bien'],
] as const)('French spelling of %s: %s', (dialect, words, expected) => expect(speakerOf(dialect).spell('latin-french', words)).toBe(expected));
