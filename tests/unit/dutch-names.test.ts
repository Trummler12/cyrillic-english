// Stress that only other forms of a word show, and names that other languages spell in one way.
import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const { say, spell } = speakerOf('nl-nl');

it('a form has the stress of its word', () => {
  expect(say('vertel problemen minuten betere')).toBe('vɘrtˈɛl prɔblˈeːmɘn minˈytɘn bˈeːtɘrɘ');
});

it('a c before a stressed e or i is an s', () => expect(say('cijfers')).toBe('sˈɛjfɘrs'));

it('the schwa is an e, as in the names of cities and painters', () => {
  expect(spell('cyrillic-russian', 'amsterdam vermeer')).toBe('амстердам вермер');
  expect(spell('cyrillic-bulgarian', 'rotterdam')).toBe('ротердам');
  expect(spell('cyrillic-ukrainian', 'nederland')).toBe('недерлант');
  expect(spell('kana-katakana', 'amsterdam eindhoven')).toBe('アムステルダム エイントホーヴェン');
});
