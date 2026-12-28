// What the sources write in different ways must not end up in different spellings.
import { expect, it } from 'vitest';
import { judgeBlock } from '../../src/lang/detect.ts';
import { speakerOf } from './speaker.ts';

const { say, spell } = speakerOf('it-it');

it('words that rhyme are read alike', () => {
  expect(say('sai mai fai noi voi poi puoi')).toBe('sˈaj mˈaj fˈaj nˈoj vˈoj pˈɔj pwˈɔj');
  expect(say('famiglia famiglie sogno lascio')).toBe('famˈiʎa famˈiʎe sˈoɲo lˈaʃo');
  expect(spell('cyrillic-russian', 'sai fai')).toBe('сай фай');
});

it('no vowel is long before the r of a closed syllable', () => {
  expect(say('parlo farlo dirla aiutarmi')).toBe('pˈarlo fˈarlo dˈirla ajutˈarmi');
  expect(say('padre dice amici')).toBe('pˈaːdre dˈiːtʃe amˈiːtʃi');
  expect(spell('kana-katakana', 'carlo')).toBe('カルロ');
});

it('the usual reading comes before regional ones', () => expect(say('perché giorno dirigente egli freddo')).toBe('perkˈe dʒˈorno diridʒˈɛnte ˈeʎi frˈedːo'));

it('knows more words with an apostrophe, and "sui"', () => {
  expect(say("dev'essere sott'acqua cent'anni quarant'anni sui")).toBe('devˈɛsːere sotːˈakːwa tʃentˈanːi kwarantˈanːi sˈuj');
});

it('short headings with a single letter', () => {
  expect(['Vitamina K', 'Juventus v Milan'].map((heading) => judgeBlock([heading], ['it'], 'it')[0])).toEqual(['it', 'it']);
});
