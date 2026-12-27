import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSample } from '../../src/engine/coverage.ts';
import { packFor } from '../../src/engine/packs/index.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';

describe('Telugu and Kannada', () => {
  it.each([
    ['a mark for no vowel at the end', 's k ˈuː l', 'స్కూల్', 'ಸ್ಕೂಲ್'],
    ['a round sign for a nasal', 'k ə m p j ˈuː t ə ɹ', 'కంప్యూటర్', 'ಕಂಪ್ಯೂಟರ್'],
    ['a long vowel at the end', 's ˈɪ t i', 'సిటీ', 'ಸಿಟೀ'],
    ['short e', 'b ˈɛ t ə ɹ', 'బెటర్', 'ಬೆಟರ್'],
    ['long e', 'ɡ ˈeɪ m', 'గేమ్', 'ಗೇಮ್'],
    ['the a of "bank"', 'b ˈæ ŋ k', 'బ్యాంక్', 'ಬ್ಯಾಂಕ್'],
    ['the same at the start', 'ˈæ p ə l', 'యాపల్', 'ಯಾಪಲ್'],
    ['a letter for ai', 't ˈaɪ m', 'టైమ్', 'ಟೈಮ್'],
    ['a letter for au', 'h ˈaʊ s', 'హౌస్', 'ಹೌಸ್'],
    ['య at the end', 'b ˈɔɪ', 'బాయ్', 'ಬಾಯ್'],
    ['యి elsewhere', 'p ˈɔɪ n t', 'పాయింట్', 'ಪಾಯಿಂಟ್'],
    ['no vowel letter after ai', 'f ˈaɪ ə ɹ', 'ఫైర్', 'ಫೈರ್'],
    ['య after an i', 'p i ˈæ n oʊ', 'పియానో', 'ಪಿಯಾನೋ'],
    ['the same before e', 'k ɹ i ˈeɪ t', 'క్రియేట్', 'ಕ್ರಿಯೇಟ್'],
    ['a letter for n before s', 's ˈaɪ ə n s', 'సైన్స్', 'ಸೈನ್ಸ್'],
    ['య before an i after another vowel', 'ɡ ˈoʊ ɪ ŋ', 'గోయింగ్', 'ಗೋಯಿಂಗ್'],
    ['and before a schwa after an i', 'ˈɪ d i ə t', 'ఇడియట్', 'ಇಡಿಯಟ್'],
    ['a round sign after au', 's ˈaʊ n d', 'సౌండ్', 'ಸೌಂಡ್'],
    ['a plain vowel after a joined l', 'b l ˈæ k', 'బ్లాక్', 'ಬ್ಲಾಕ್'],
    ['but not after an r by itself', 'ɹ ˈæ t', 'ర్యాట్', 'ರ್ಯಾಟ್'],
    ['య before an e in German', 'ɡ ˈeː ɘ n', 'గేయెన్', 'ಗೇಯೆನ್', 'de-de'],
    ['ియే for "Familie"', 'f a m ˈiː l j ɘ', 'ఫామీలియే', 'ಫಾಮೀಲಿಯೇ', 'de-de'],
    ['parts of a word side by side', 'f ˈʊ t b ˌɔː l', 'ఫుట్\u200cబాల్', 'ಫುಟ್\u200cಬಾಲ್'],
    ['the same in "website"', 'w ˈɛ b s ˌaɪ t', 'వెబ్\u200cసైట్', 'ವೆಬ್\u200cಸೈಟ್'],
    ['and in "online"', 'ˈɔ n l ˌaɪ n', 'ఆన్\u200cలైన్', 'ಆನ್\u200cಲೈನ್'],
    ['but not at the end', 'dʒ ˈɔ b s', 'జాబ్స్', 'ಜಾಬ್ಸ್'],
    ['వ for w', 'w ˈiː k ˌɛ n d', 'వీకెండ్', 'ವೀಕೆಂಡ್'],
    ['యూ for ü', 'm ˈʏ n ç ɘ n', 'మ్యూన్ఖెన్', 'ಮ್ಯೂನ್ಖೆನ್', 'de-de'],
    ['ియో in German', 'm ɪ l j ˈoː n', 'మిలియోన్', 'ಮಿಲಿಯೋನ್', 'de-de'],
  ] as [string, string, string, string, 'de-de'?][])('%s: %s', (_rule, ipa, telugu, kannada, dialect) => {
    expect(createTransliterator(packFor('telugu-standard', dialect ?? 'en-us'))(ipa)!.text).toBe(telugu);
    expect(createTransliterator(packFor('kannada-standard', dialect ?? 'en-us'))(ipa)!.text).toBe(kannada.normalize('NFC'));
  });

  it.each(['en-us', 'en-gb', 'de-de'] as const)('place signs only after consonants in the words of %s', (dialect) => {
    const { ipa } = parseSample(readFileSync(`public/sample/${dialect}.tsv`, 'utf8'));
    const all = (variant: 'telugu-standard' | 'kannada-standard') => {
      const spell = createTransliterator(packFor(variant, dialect));
      return ipa.map((one) => spell(one)?.text ?? '');
    };
    const telugu = /^(?:(?:[అ-ఔ]|(?:[క-హ]్\u200c?)*[క-హ][ా-ౌ]?)ం?|(?:[క-హ]్\u200c?)*[క-హ]్$)+$/u;
    const kannada = /^(?:(?:[ಅ-ಔ]|(?:[ಕ-ಹ]್\u200c?)*[ಕ-ಹ][ಾ-ೌ]*)ಂ?|(?:[ಕ-ಹ]್\u200c?)*[ಕ-ಹ]್$)+$/u;
    expect(all('telugu-standard').filter((text) => !telugu.test(text))).toEqual([]);
    expect(all('kannada-standard').filter((text) => !kannada.test(text) || /\p{Cn}/u.test(text))).toEqual([]);
  });
});
