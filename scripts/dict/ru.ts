import { isVowel } from '../../src/engine/phonemes.ts';
import { lengthened } from './convert.ts';
import { fromWiktionary } from './from-wiktionary.ts';
import type { Dictionaries } from './sources.ts';

const VOWELS: Readonly<Record<string, string>> = { а: 'a', о: 'o', у: 'u', ы: 'ɨ', э: 'ɛ', и: 'i', я: 'a', ё: 'ɵ', ю: 'u', е: 'e' };
const CONSONANTS: Readonly<Record<string, string>> = {
  б: 'b', в: 'v', г: 'ɡ', д: 'd', ж: 'ʐ', з: 'z', й: 'j', к: 'k', л: 'l', м: 'm', н: 'n', п: 'p', р: 'r', с: 's', т: 't', ф: 'f', х: 'x', ц: 'ts', ч: 'tɕ', ш: 'ʂ', щ: 'ɕː',
};
const VOICELESS: Readonly<Record<string, string>> = { b: 'p', v: 'f', ɡ: 'k', d: 't', ʐ: 'ʂ', z: 's' };
const VOICED = Object.fromEntries(Object.entries(VOICELESS).map(([voiced, voiceless]) => [voiceless, voiced]));

/** Groups of letters that are not read as written. The words with a "г" that is one are left alone. */
const GROUPS: readonly (readonly [RegExp, string])[] = [
  [/(?<=[ое]\u0301?)г(?=о\u0301?(?:ся)?$)/, 'в'], [/^((?:[нп][еао]\u0301?)?(?:мн|стр|д[оа]\u0301?р|уб))([ое]\u0301?)во/, '$1$2го'], [/^сего/, 'сево'], [/ть?ся$/, 'цца'], [/^что(?!\u0301?ж)/, 'што'], [/^(ни|кое)-?что/, '$1што'],
  [/[сз]ч|жч/, 'щ'], [/стн/, 'сн'], [/здн/, 'зн'], [/(?<=[уа]\u0301?)вств/, 'ств'], [/лнц/, 'нц'], [/рдц/, 'рц'], [/г(?=к)/, 'х'], [/сш|зш/, 'шш'], [/зж|сж/, 'жж'],
];

interface Sound {
  sound: string;
  soft: boolean;
  /** For vowels: whether the stress is on it. */
  stress?: boolean;
}

/** Reads a form with the mark for its stress. Which vowels there are depends on that, so without the mark there is no reading. */
export function read(form: string): string | null {
  const text = GROUPS.reduce((all, [from, to]) => all.replace(from, to), form.toLowerCase().normalize('NFC').replaceAll('\u0300', ''));
  const letters = [...text.replaceAll('\u0301', '')];
  if (!/[\u0301ё]/.test(text) && letters.filter((one) => one in VOWELS).length > 1) return null;
  const sounds: Sound[] = [];
  const marks = new Set<number>();
  for (let i = 0, at = -1; i < text.length; i++) {
    if (text[i] === '\u0301') marks.add(at);
    else at++;
  }
  for (const [i, letter] of letters.entries()) {
    const before = letters[i - 1];
    if (letter in VOWELS) {
      if (/[яёюе]/.test(letter) && (before === undefined || /[ьъаоуыэияёюе]/.test(before))) sounds.push({ sound: 'j', soft: true });
      else if (before === 'ь' && /[ио]/.test(letter)) sounds.push({ sound: 'j', soft: true });
      sounds.push({ sound: VOWELS[letter]!, soft: /[яёюеи]/.test(letter), stress: marks.has(i) || letter === 'ё' });
    } else if (CONSONANTS[letter]) {
      sounds.push({ sound: CONSONANTS[letter]!, soft: /[йчщ]/.test(letter) || (!/[жшц]/.test(letter) && /[яёюеиь]/.test(letters[i + 1] ?? '')) });
    } else if (letter !== 'ь' && letter !== 'ъ') return null;
  }

  // Next to each other, consonants are all voiced or all voiceless, and all of them soft in some groups.
  for (let i = sounds.length - 1; i >= 0; i--) {
    const [own, next] = [sounds[i]!, sounds[i + 1]];
    if (isVowel(own.sound)) continue;
    if (!next || (!isVowel(next.sound) && (next.sound in VOICED || /^(?:x|ts|tɕ|ɕː)$/.test(next.sound)))) own.sound = VOICELESS[own.sound] ?? own.sound;
    else if (next.sound in VOICELESS && next.sound !== 'v') own.sound = VOICED[own.sound] ?? own.sound;
    if (next?.soft && ((/^[sz]$/.test(own.sound) && /^[tdnszl]$/.test(next.sound)) || (own.sound === 'n' && /^(?:[tdns]|tɕ|ɕː)$/.test(next.sound)) || (/^[td]$/.test(own.sound) && /^[tdn]$/.test(next.sound)) || (/^[vf]$/.test(own.sound) && /^[pbvfm]$/.test(next.sound)))) own.soft = true;
  }
  if (sounds.at(-1)!.sound === 'ɡ') sounds.at(-1)!.sound = 'k';

  const stressed = Math.max(sounds.findIndex(({ stress }) => stress), sounds.filter(({ sound }) => isVowel(sound)).length === 1 ? sounds.findIndex(({ sound }) => isVowel(sound)) : -1);
  const vowels = sounds.flatMap(({ sound }, i) => (isVowel(sound) ? [i] : []));
  return lengthened(sounds.map(({ sound, soft }, i) => {
    if (!isVowel(sound)) return soft && !/^(?:j|tɕ|ɕː|ʂ|ʐ|ts)$/.test(sound) ? `${sound}ʲ` : sound;
    const [before, after] = [sounds[i - 1], sounds[i + 1]];
    const hissing = /^(?:ʂ|ʐ|ts)$/.test(before?.sound ?? '');
    const wasSoft = before !== undefined && !isVowel(before.sound) && before.soft;
    const softAfter = after !== undefined && !isVowel(after.sound) && after.soft;
    if (i === stressed || sounds[i]!.stress) {
      if (hissing) return `ˈ${({ e: 'ɛ', i: 'ɨ', ɵ: 'o' } as Record<string, string>)[sound] ?? sound}`;
      if (wasSoft && softAfter) return `ˈ${({ a: 'æ', u: 'ʉ', o: 'ɵ' } as Record<string, string>)[sound] ?? sound}`;
      return `ˈ${sound === 'o' && wasSoft ? 'ɵ' : sound}`;
    }
    const last = i === sounds.length - 1;
    if (sound === 'u') return wasSoft && softAfter ? 'ʉ' : 'ʊ';
    if (sound === 'i') return hissing ? 'ɨ' : 'ɪ';
    if (sound === 'ɨ') return 'ɨ';
    if (sound === 'ɛ') return 'ɛ';
    if (sound === 'e') return hissing ? 'ɨ' : !last ? 'ɪ' : before?.sound === 'j' && sounds[i - 2]?.sound === 'o' && i - 2 !== stressed ? 'ə' : 'e';
    if (wasSoft) return last || (after!.sound !== 'j' && vowels.at(-1) === i && i > stressed && !softAfter) ? 'ə' : 'ɪ';
    return i === 0 || vowels[vowels.indexOf(i) + 1] === stressed ? 'ɐ' : 'ə';
  }).join(' '));
}

/** The usual one of several words with the same letters, with the mark for its stress. */
const MEANT = `она́ оно́ на́до моя́ мою́ по́сле по́ле доро́га и́ми вина́ ку́чу кро́ви пото́м тако́й кака́я како́й помо́чь са́мом мину́т пора́ гото́в са́мое смогу́ тому́ кому́ по́мнишь по́мню по́мните по́мнить по́мни глаза́ ма́тери господа́ ма́ло самого́ самому́
са́мой больша́я больши́е большу́ю больши́м на́чал е́ду вести́ ку́рсе пи́тер семью́ пе́рвой пе́рвую звоно́к пра́вила пра́вило пра́вил дала́ то́ни выхо́дит выходи́ть вода́ писа́ть писа́л за́пах си́лу си́ла нача́ло су́ка тест посте́ли уро́к умру́ малы́шка
душа́ ду́шу го́сти деньга́ми спала́ ко́пы гей вину́ лю́бим попа́ли су́чка ли́чное сте́ну стене́ куплю́ во́зраста па́ры коне́шно щита́ю щита́ет щита́ешь щита́ть щита́ете щита́ют щита́л звонки́ виски́ узна́ют пошло́ выходи́`;

const USUAL: Readonly<Record<string, string>> = {
  ...Object.fromEntries(MEANT.split(/\s+/).map((form) => [form.replace('\u0301', '').replace(/^щита/, 'счита').replace('шно', 'чно'), read(form)!])),
  // Short words lean on the next one, so that their vowel is that of the syllable before the stress.
  в: 'v', с: 's', к: 'k', б: 'p', ж: 'ʂ', а: 'a', на: 'n a', за: 'z a', как: 'k a k', о: 'ɐ', по: 'p ɐ', до: 'd ɐ', со: 's ɐ', во: 'v ɐ', ко: 'k ɐ', от: 'ɐ t', об: 'ɐ p', про: 'p r ɐ', под: 'p ɐ t', над: 'n ɐ t',
  из: 'ɪ s', без: 'bʲ ɪ s', для: 'dʲ lʲ ə', же: 'ʐ ɨ', ни: 'nʲ ɪ', не: 'nʲ ɪ', при: 'pʲ rʲ ɪ', уже: 'ʊ ʐ ˈɛ', то: 't o', ага: 'ɐ ɡ ˈa', чем: 'tɕ ˈe m', черных: 'tɕ ˈo r n ɨ x', ленин: 'lʲ ˈe nʲ ɪ n', казань: 'k a z ˈa nʲ', чайковский: 'tɕ a j k ˈo f sʲ kʲ i', м: 'mʲ ˈe t r', хм: 'x m',
};

/**
 * What Wiktionary shows of each vowel and its neighbours is narrower than any script can write. What counts is that an o
 * without the stress is an a, and an e there an i: "харашо", as in "カラショ". Every щ is long, so its length tells nothing.
 */
const BROAD: Readonly<Record<string, string>> = { ɐ: 'a', ə: 'a', æ: 'a', ɪ: 'i', ʊ: 'u', ʉ: 'u', ɵ: 'o', ɛ: 'e', 'ɕː': 'ɕ' };
const broad = (phonemes: string): string => phonemes.split(' ').map((one) => (one.startsWith('ˈ') ? 'ˈ' : '') + (BROAD[one.replace('ˈ', '')] ?? one.replace('ˈ', ''))).join(' ');

const letters = /^[а-яё]+$/;

export const russian = (): Promise<Dictionaries> => fromWiktionary({
  language: 'Russian',
  code: 'ru',
  letters,
  dialects: { 'ru-ru': (tags) => (tags.length === 0 ? 0.5 : tags.join() === 'stressed' ? 0.6 : tags.join() === 'unstressed' ? 0.55 : null) },
  // The marks around a "ʲ" say that not everyone has it, and so do those around a vowel.
  changes: [[/[⁽⁾]|\([ɪəʊ]\)/g, '']],
  // The j of "-ий" and "-ый" is hardly heard and in no name: "Чайковский" is "ჩაიკოვსკი" and "Чајковски".
  finish: (phonemes, word) => (/[иы]й$/.test(word) ? broad(phonemes).replace(/(?<=(?:^| )[iɨ]) j$/, '') : broad(phonemes)),
  alike: (word) => word.replaceAll('ё', 'е'),
  read,
  readsNames: true,
  usual: Object.fromEntries(Object.entries(USUAL).map(([word, phonemes]) => [word, broad(phonemes)])),
});
