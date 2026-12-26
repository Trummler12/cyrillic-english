import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { lookUp, parseDictionary } from '../../src/lang/dictionary.ts';
import { judgeBlock, judgeSentence } from '../../src/lang/detect.ts';
import { homographWords, isResolvable, pickPronunciation } from '../../src/lang/homographs.ts';
import { findWords, isAcronym, isShortened } from '../../src/lang/words.ts';

const load = (id: string) => parseDictionary(readFileSync(new URL(`../../public/dict/${id}.tsv`, import.meta.url), 'utf8'));
const us = load('en-us');
const gb = load('en-gb');

describe('judgeSentence', () => {
  it.each([
    'The model was trained on a large amount of text.',
    "I don't know what you are talking about.",
    'A large model is a machine learning model, typically a neural network, trained on a vast amount of text.',
  ])('accepts %s', (s) => expect(judgeSentence(s)).toBe('english'));

  it.each([
    'Das Modell wurde mit einer grossen Menge Text trainiert.',
    'De man in de auto was op weg naar huis.',
    'Le modèle a été entraîné sur beaucoup de textes.',
    'Модель была обучена на большом объёме текста.',
    'Jeg vil gerne have det til i morgen.',
  ])('rejects %s', (s) => expect(judgeSentence(s)).toBe('other'));

  it('leaves names undecided', () => expect(judgeSentence('Angela Merkel, Berlin')).toBe('unsure'));
});

describe('judgeBlock', () => {
  it('lets an unsure sentence follow its neighbours', () => {
    expect(judgeBlock(['This is what they said to us.', 'Nice weather.'], false)).toEqual([true, true]);
    expect(judgeBlock(['Das ist nicht das, was ich meine.', 'Nice weather.'], true)).toEqual([false, false]);
  });

  it('trusts the declared language for headings only', () => {
    expect(judgeBlock(['Large Language Model'], true)).toEqual([true]);
    expect(judgeBlock(['Large Language Model'], false)).toEqual([false]);
  });
});

describe('findWords', () => {
  const keys = (text: string) => findWords(text).map((w) => w.key);
  it('normalises case and apostrophes', () => expect(keys('Don’t STOP it')).toEqual(["don't", 'stop', 'it']));
  it('ignores addresses, handles and mixed tokens', () => {
    expect(keys('see example.com or @name, mail me@site.org, b2b #tag naïve')).toEqual(['see', 'or', 'mail']);
  });
  it('leaves words with characters inside alone', () => {
    expect(keys('infor\u00ADmation zero\u200Bwidth re\u0301sume\u0301 fine')).toEqual(['fine']);
  });
  it('keeps words at the end of a sentence', () => expect(keys('The end. Go on.')).toEqual(['the', 'end', 'go', 'on']));
});

it('isAcronym spots capitals inside normal text only', () => {
  expect(isAcronym('US', 'The US and us')).toBe(true);
  expect(isAcronym('US', 'TELL US MORE')).toBe(false);
  expect(isAcronym('I', 'and I said')).toBe(false);
  expect(isAcronym('WHO', 'WHO')).toBe(true);
});

describe('homographs', () => {
  const say = (sentence: string, word: string) => {
    const words = findWords(sentence);
    return pickPronunciation(word, lookUp(us, word) ?? [], { sentence, words, at: words.findIndex(({ key }) => key === word) });
  };

  it.each([
    ['They will lead the way', 'lead', 'l ˈiː d'],
    ['An old lead pipe', 'lead', 'l ˈɛ d'],
    ['I want to read this', 'read', 'ɹ ˈiː d'],
    ['I have already read this', 'read', 'ɹ ˈɛ d'],
    ['We live in a small town', 'live', 'l ˈɪ v'],
    ['A live concert', 'live', 'l ˈaɪ v'],
    ['Please close the door', 'close', 'k l ˈoʊ z'],
    ['It was very close to us', 'close', 'k l ˈoʊ s'],
    ['A new record', 'record', 'ɹ ˈɛ k ə ɹ d'],
    ['We must record it', 'record', 'ɹ ə k ˈɔː ɹ d'],
    ['The use of force', 'use', 'j ˈuː s'],
    ['You can use it', 'use', 'j ˈuː z'],
    ['Does it use much', 'use', 'j ˈuː z'],
    ['Does he read books', 'read', 'ɹ ˈiː d'],
    ['He read it', 'read', 'ɹ ˈɛ d'],
    ['It uses the tool', 'uses', 'j ˈuː z ɪ z'],
    ['It has many uses', 'uses', 'j ˈuː s ɪ z'],
    // An adjective before it, "of" after it, or an object after it.
    ['Animals show aggressive conduct', 'conduct', 'k ˈɑː n d ə k t'],
    ['Export of goods', 'export', 'ˈɛ k s p ɔː ɹ t'],
    ['Then attribute the quote', 'attribute', 'ə t ɹ ˈɪ b j ˌuː t'],
    ['She refuses to combine them', 'combine', 'k ə m b ˈaɪ n'],
    ['The journal uses several methods', 'uses', 'j ˈuː z ɪ z'],
    ['We all use it', 'use', 'j ˈuː z'],
    ['It helped construct the building', 'construct', 'k ə n s t ɹ ˈʌ k t'],
    ['The latest update', 'update', 'ˈʌ p d ˌeɪ t'],
    ['At the White House the next day', 'house', 'h ˈaʊ s'],
    ['Several diagnoses', 'diagnoses', 'd ˌaɪ ə ɡ n ˈoʊ s i z'],
    // Punctuation keeps words apart.
    ['Reports of police abuse, the paper wrote', 'abuse', 'ə b j ˈuː s'],
    // The usual reading, where nothing speaks against it.
    ['Abstract art', 'abstract', 'ˈæ b s t ɹ ˌæ k t'],
    ['They implement the plan', 'implement', 'ˈɪ m p l ə m ɛ n t'],
    ['Polish food', 'polish', 'p ˈoʊ l ɪ ʃ'],
    ['Do you polish shoes', 'polish', 'p ˈɑː l ɪ ʃ'],
    ['He was born in Reading', 'reading', 'ɹ ˈɛ d ɪ ŋ'],
    ['He believes in reading', 'reading', 'ɹ ˈiː d ɪ ŋ'],
  ])('%s', (sentence, word, expected) => expect(say(sentence, word)).toBe(expected));

  it('tells "analyses" and "diagnoses" apart in British too', () => {
    const say = (sentence: string, word: string) => {
      const words = findWords(sentence);
      return pickPronunciation(word, lookUp(gb, word)!, { sentence, words, at: words.findIndex(({ key }) => key === word) });
    };
    expect(say('Several diagnoses', 'diagnoses')).toBe('d ˌaɪ ə ɡ n ˈəʊ s iː z');
    expect(say('Several analyses', 'analyses')).toBe('ə n ˈæ l ɪ s ˌiː z');
    expect(say('She analyses the data', 'analyses')).toBe('ˈæ n ə l ˌaɪ z i z');
  });

  it.each([['Read more', 'read'], ["We'll do it live", 'live'], ['I read the book yesterday', 'read'], ['Colour attribute', 'attribute'], ['Two axes', 'axes'], ['The team was upset', 'upset']])('skips the unclear %s', (sentence, word) =>
    expect(say(sentence, word)).toBeNull());

  it('has every listed word in the dictionary', () => {
    for (const dict of [us, gb]) expect(homographWords().filter((w) => !lookUp(dict, w))).toEqual([]);
  });

  // The sources lack one of the two readings here, so the word is skipped where that one is meant.
  it('has both readings, apart from known gaps in the data', () => {
    const gaps = (dict: typeof us) => homographWords().filter((w) => !isResolvable(w, lookUp(dict, w) ?? [])).sort();
    expect(gaps(us)).toEqual([
      'analyses', 'consort', 'diagnoses', 'discard', 'escorts', 'exploits', 'export', 'exports', 'frequent', 'interchange', 'invert',
      'invite', 'overthrow', 'perfume', 'recount', 'retard', 'transplant', 'transplants',
    ]);
    expect(gaps(gb)).toEqual([
      'axes', 'consort', 'diagnoses', 'discard', 'dove', 'exploits', 'incline', 'increases', 'interchange',
      'invite', 'overthrow', 'recount', 'retard', 'transplants',
    ]);
  });
});

describe('abbreviations', () => {
  it.each(['pm', 'vs', 'tv', 'dvds', 'st', 'oct', 'nov', 'rev', 'gov', 'ave', 'id'])('leaves out "%s", which is not read as the dictionary says', (word) => {
    for (const dict of [us, gb]) expect(lookUp(dict, word)).toBeFalsy();
  });

  it('reads "Dr." as doctor, and keeps "ok" and words that only look spelled out', () => {
    expect(lookUp(us, 'dr')![0]).toBe('d ˈɑː k t ə ɹ');
    expect(lookUp(gb, 'dr')![0]).toBe('d ˈɒ k t ə');
    expect(lookUp(us, 'ok')).toEqual(['ˈoʊ k ˈeɪ']);
    expect(lookUp(us, 'abs')).toEqual(['ˈæ b z']);
  });

  it.each([
    ['See fig. 3 below', 'fig', true],
    ['It is no. 5 on the list', 'no', true],
    ['Open on Sat., Sun. and Mon.', 'sat', true],
    ['The answer is no. We left', 'no', false],
    ['The answer is no', 'no', false],
    ['i like this house. it is very good', 'house', false],
    ['It was a success. (Not for everyone.)', 'success', false],
    ['Cats, dogs etc. are fine', 'etc', false],
    ['We met at 5:30 am in town', 'am', true],
    ['Here I am in town', 'am', false],
  ])('tells in "%s" whether "%s" is shortened', (text, key, expected) => {
    const word = findWords(text).find((w) => w.key === key)!;
    expect(isShortened(word, text.slice(0, word.start), text.slice(word.end))).toBe(expected);
  });
});

describe('endings', () => {
  it.each(['wanted', 'needed', 'invited', 'roses', 'places', 'houses', 'judges'])('have the same vowel in "%s" as in others', (word) => {
    expect(lookUp(us, word)![0]).toMatch(/ ɪ [dz]$/);
  });
  it.each(['naked', 'sacred'])('are left alone in "%s", where they are part of the word', (word) => {
    expect(lookUp(us, word)![0]).toMatch(/ ə d$/);
  });
});
