import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const { say, spell, faulty, detect } = speakerOf('uk-ua');

it('every entry works', () => expect(faulty()).toEqual([]));

it.each([
  // Vowels keep their sound without the stress, unlike in Russian.
  ['молоко людина великий', 'mɔlɔkˈɔ lʲudˈɪna vɛlˈɪkɪj'],
  // Consonants stay voiced at the end; a "в" there is nearly a vowel.
  ['дід любов', 'dʲˈid lʲubˈɔw'],
  ['гарний ґанок', 'hˈarnɪj ɡˈanɔk'],
  ['життя здається що', 'ʒɪtʲːˈa zdajˈɛtsʲːa ʃtʃˈɔ'],
])('%s', (words, expected) => expect(say(words)).toBe(expected));

it('is told from Russian', () => {
  expect(detect('Кіт спить на дивані і не хоче виходити з дому.')).toEqual(['uk']);
  expect(detect('Це дуже добра книга, але я не маю часу.')).toEqual(['uk']);
  expect(detect('Это очень хорошая книга, но у меня нет времени.')).toEqual(['ru']);
});

it('reads what texts write with either apostrophe', () => expect(say("п'ять комп'ютер")).toBe('pjˈatʲ kɔmpjˈutɛr'));

it('a "в" at the end of a syllable is nearly a vowel in other scripts too', () => {
  expect(spell('kana-katakana', 'любов')).toBe('リュボウ');
});
