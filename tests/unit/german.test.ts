import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { wiktionaryToIpa } from '../../scripts/dict/de-convert.ts';
import { formatIpa, isPhoneme, parseIpa, stripStress } from '../../src/engine/phonemes.ts';
import { isSound, toSegments } from '../../src/engine/phonetics.ts';
import { PACKS } from '../../src/engine/packs/index.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';
import { judgeSentence } from '../../src/lang/detect.ts';
import { lookUp, onlyStressDiffers, parseDictionary } from '../../src/lang/dictionary.ts';
import { RULES } from '../../src/lang/rules.ts';
import { findWords } from '../../src/lang/words.ts';
import type { ScriptVariant } from '../../src/shared/catalog.ts';

const dictionary = parseDictionary(readFileSync('public/dict/de-de.tsv', 'utf8'));
const { letters, pickPronunciation, isShortened } = RULES.de;
const sound = (word: string): string => (lookUp(dictionary, word, RULES.de)?.[0] ?? '-').replaceAll(' ', '');

it.each([
  ['/ˈfaːɐ̯ˌʁaːt/', 'f ˈaː ɐ ʁ ˌaː t'],
  ['/ˈhɔɪ̯zɐ/', 'h ˈɔɪ z ɐ'],
  ['/t͡svaɪ̯/', 'ts v aɪ'],
  ['/ˈleːbn̩/', 'l ˈeː b ɘ n'],
  ['/faˈmiːli̯ə/', 'f a m ˈiː l j ɘ'],
  ['/mɪlç/', 'm ɪ l ç'],
  ['/ʁɛstoˈʁɑ̃ː/', 'ʁ ɛ s t o ʁ ˈa ŋ'],
])('reads %s from Wiktionary', (source, ipa) => expect(wiktionaryToIpa(source)).toBe(ipa));

it('gives nothing for sounds that no script is described for', () => expect(wiktionaryToIpa('/ˈɬa/')).toBeNull());

describe('the German dictionary', () => {
  it('contains only known phonemes, and a stress in every word', () => {
    const all = new Set<string>();
    const flat: string[] = [];
    for (const [word, entry] of dictionary) {
      if (entry === '') continue;
      for (const ipa of entry.split('|')) {
        for (const p of parseIpa(ipa.replace('^', ''))) all.add(p);
        if (!ipa.includes('ˈ')) flat.push(word);
      }
    }
    expect([...all].filter((p) => !isPhoneme(stripStress(p)) || !toSegments([p]).every((s) => isSound(s.sound)))).toEqual([]);
    expect(flat).toEqual([]);
  });

  it.each([
    ['richtig', 'ʁˈɪçtɪç'], ['könige', 'kˈøːnɪɡɘ'], ['leben', 'lˈeːbɘn'], ['daran', 'daʁˈan'], ['unmöglich', 'ˈʊnmøːklɪç'],
    ['übersetzt', 'ˌyːbɐzˈɛtst'], ['ist', 'ˈɪst'], ['anders', 'ˈandɐs'], ['tun', 'tˈuːn'], ['die', 'dˈiː'], ['kosten', 'kˈɔstɘn'],
  ])('has the usual pronunciation of "%s"', (word, expected) => expect(sound(word)).toBe(expected));

  it('gives Swiss spellings the vowel of those with ß', () => {
    for (const [swiss, german] of [['strasse', 'straße'], ['grosse', 'große'], ['fuss', 'fuß'], ['weiss', 'weiß'], ['schliessen', 'schließen']]) {
      expect(sound(swiss!)).toBe(sound(german!));
    }
    // Words of their own.
    expect(sound('masse')).toBe('mˈasɘ');
    expect(sound('busse')).toBe('bˈʊsɘ');
    // From before 1996.
    expect(sound('daß')).toBe(sound('dass'));
  });

  it.each(['modern', 'umfahren', 'montage'])('leaves out "%s", which is two words', (word) => expect(sound(word)).toBe('-'));

  it.each([
    ['besondere', 'bɘzˈɔndɘʁɘ'], ['jener', 'jˈeːnɐ'], ['tausend', 'tˈaʊzɘnt'], ['jeglicher', 'jˈeːklɪçɐ'],
    ['schlossen', 'ʃlˈɔsɘn'], ['floss', 'flˈɔs'], ['ross', 'ʁˈɔs'], ['schoss', 'ʃˈɔs'],
    ['darum', 'daʁˈʊm'], ['wiederholen', 'viːdɐhˈoːlɘn'], ['durchaus', 'dʊʁçˈaʊs'],
  ])('does not mistake "%s" for another word or form', (word, expected) => expect(sound(word)).toBe(expected));

  it('takes the short form of "es"', () => expect(sound("geht's")).toBe('ɡˈeːts'));
});

describe('words with and without a capital', () => {
  const say = (sentence: string, word: string): string | undefined => {
    const words = findWords(sentence, letters);
    const at = words.findIndex(({ text }) => text === word);
    return pickPronunciation(words[at]!.key, lookUp(dictionary, words[at]!.key, RULES.de)!, { sentence, words, at })?.replaceAll(' ', '');
  };
  it('are told apart within a sentence', () => {
    expect(say('Das ist der Weg nach Hause.', 'Weg')).toBe('vˈeːk');
    expect(say('Er ist schon weg.', 'weg')).toBe('vˈɛk');
    expect(say('Sie sucht nach der Sucht.', 'sucht')).toBe('zˈuːxt');
    expect(say('Sie sucht nach der Sucht.', 'Sucht')).toBe('zˈʊxt');
  });
  it('stay as they are at the beginning of one', () => {
    expect(say('Weg damit!', 'Weg')).toBeUndefined();
    expect(say('Die Frau geht.', 'Die')).toBe('dˈiː');
    // Hardly anyone means "daten" for going on a date.
    expect(say('Daten fehlen.', 'Daten')).toBe('dˈaːtɘn');
    expect(say('Eis ist kalt.', 'Eis')).toBe('ˈaɪs');
  });
});

describe('compounds that the dictionary lacks', () => {
  it.each([
    ['gerichtsmediziner', 'ɡɘʁˈɪçtsmeditsˌiːnɐ'], ['sicherheitssystem', 'zˈɪçɐhaɪtszʏstˌeːm'], ['polizeiarbeit', 'pˌolitsˈaɪˌaʁbaɪt'],
    ['radverkehr', 'ʁˈaːtfɛɐkˌeːɐ'], ['kraftfeld', 'kʁˈaftfˌɛlt'], ['todesspritze', 'tˈoːdɘsʃpʁˌɪtsɘ'], ['reinkommen', 'ʁˈaɪnkˌɔmɘn'],
    ['bevölkerungsfortschreibung', 'bɘfˈœlkɘʁʊŋsfˌɔʁtʃʁaɪbʊŋ'],
    // "Zu" is short in verbs, but not in "Zug" and "Zukunft".
    ['rauszukommen', 'ʁˈaʊstsukˌɔmɘn'], ['abzusenken', 'ˈaptsuzˌɛŋkɘn'], ['lebenszukunft', 'lˈeːbɘnstsˌuːkʊnft'], ['nachtzuges', 'nˈaxttsˌuːɡɘs'],
  ])('reads "%s" as its parts', (word, expected) => {
    expect(dictionary.has(word)).toBe(false);
    expect(sound(word)).toBe(expected);
  });

  it.each([
    ['marshall', 'a name'], ['breakfast', 'English'], ['sandwich', 'English'], ['umgehen', 'two verbs'],
    ['deponierender', 'an ending that is a word'], ['eigenverbrauches', 'no "verb"'], ['richterlicheren', 'an ending'], ['xyzhaus', 'an unknown part'],
    ['wiederholst', 'not "wied"'], ['überstrecken', 'not "übers"'], ['herbestellt', 'not "herbe"'], ['habsburgische', 'an ending'], ['leistender', 'an ending'],
  ])('leaves out "%s": %s', (word) => expect(sound(word)).toBe('-'));

  it('are left out if they can be cut in two ways that sound different', () => {
    const own = parseDictionary('stau\tʃ t ˈaʊ\nstaub\tʃ t ˈaʊ p\nbecken\tb ˈɛ k ɘ n\necken\tˈɛ k ɘ n\ncover\tk ˈa v ɐ');
    expect(lookUp(own, 'staubecken', RULES.de)).toBeNull();
    expect(lookUp(own, 'staubcover', RULES.de)).toEqual(['ʃ t ˈaʊ p k ˌa v ɐ']);
  });

  it('keep both readings of a part', () => {
    const own = parseDictionary('weg\tv ˈɛ k|^v ˈeː k\nrand\tʁ ˈa n t\nwischen\tv ˈɪ ʃ ɘ n');
    expect(lookUp(own, 'wegwischen', RULES.de)).toEqual(['v ˈɛ k v ˌɪ ʃ ɘ n', '^v ˈeː k v ˌɪ ʃ ɘ n']);
  });
});

it('tells words that differ only in their stress from others', () => {
  expect(onlyStressDiffers(lookUp(dictionary, 'unterschied', RULES.de)!)).toHaveLength(2);
  expect(onlyStressDiffers(lookUp(dictionary, 'weg', RULES.de)!)).toBeNull();
});

it.each(['käse', 'mädchen', 'später', 'waschbär'])('gives "%s" the long ä of the standard language', (word) => expect(sound(word)).toMatch(/ɛː/));

it('tells abbreviations by what follows', () => {
  const [word] = findWords('Nr. 5', letters);
  expect(isShortened(word!, '', '. 5')).toBe(true);
  expect(isShortened(word!, '', ' 5')).toBe(false);
});

it.each([
  ['z. B. hier', 'z', true], ['z. B. hier', 'b', true], ['i. d. R. gut', 'r', true], ['42 m lang', 'm', true], ['42\u00a0m lang', 'm', true],
  ['Vitamin C hilft', 'c', false], ['Plan B gilt', 'b', false],
])('in "%s", "%s" is an abbreviation: %s', (text, key, expected) => {
  const word = findWords(text, letters).find((one) => one.key === key)!;
  const start = text.toLowerCase().indexOf(key);
  expect(isShortened(word, text.slice(0, start), text.slice(start + 1))).toBe(expected);
});

it.each([
  'Das Modell wurde mit einer grossen Menge Text trainiert.',
  'Über die Brücke fährt heute kein Zug mehr, weil sie für den Verkehr gesperrt ist.',
])('recognises %s', (sentence) => {
  expect(judgeSentence(sentence, 'de')).toBe('yes');
  expect(judgeSentence(sentence, 'en')).toBe('no');
});

describe('spelling German', () => {
  const words = ['nacht', 'ich', 'schule', 'haben', 'zwei', 'müller', 'zurück', 'könig', 'rot', 'deutsch'];
  it.each([
    ['cyrillic-russian', 'нахт их шуле хабен цвай мюла цурюк кёних рот дойч'],
    ['cyrillic-ukrainian', 'нахт іх шуле габен цвай мюла цурюк кених рот дойч'],
    ['greek-modern', 'ναχτ ιχ σούλε χάμπεν τσβάι μύλα τσουρύκ κένιχ ρωτ ντόιτς'],
    ['kana-katakana', 'ナハト イヒ シューレ ハーベン ツヴァイ ミュラ ツリュック ケーニヒ ロート ドイチ'],
  ] as [ScriptVariant, string][])('in %s', (variant, expected) => {
    const spell = createTransliterator(PACKS[variant]);
    expect(words.map((word) => spell(lookUp(dictionary, word, RULES.de)![0]!)!.text).join(' ')).toBe(expected);
  });
});

it('writes the "ch" in kana with the vowel before it, and doubles it only at the end', () => {
  const spell = createTransliterator(PACKS['kana-katakana']);
  const spelled = ['noch', 'hoch', 'auch', 'tochter', 'macht', 'bach', 'buch'].map((word) => spell(lookUp(dictionary, word, RULES.de)![0]!)!.text);
  expect(spelled).toEqual(['ノッホ', 'ホーホ', 'アウホ', 'トホタ', 'マハト', 'バッハ', 'ブーフ']);
});

it('shows the weak e as dictionaries write it', () => expect(formatIpa('h ˈaː b ɘ n')).toBe('/hˈaːbən/'));
