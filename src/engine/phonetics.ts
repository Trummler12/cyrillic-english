import { stripStress } from './phonemes.ts';
import type { ScriptPack, Written } from './script-pack.ts';
import { type Consonant, SPLIT, TABLE, type Vowel } from './sounds.ts';

/** A single sound. Diphthongs and affricates are split, so that scripts can spell their parts. */
export interface Segment {
  sound: string;
  stressed: boolean;
  /** Whether it has the main stress of the word: only one does, though the source gives some words two, or only a secondary one. */
  main: boolean;
  long: boolean;
  /** The first half of a consonant that is held longer, as in the Italian "mamma". */
  twin?: 'affricate' | 'nasal' | 'other';
}

/** With the sounds below that only the engine knows. */
const SOUNDS: Record<string, Vowel | Consonant> = { ...TABLE };

/** Weak vowels that are spelled by their letter, and the full vowel that readers know it by. */
const FULL: Readonly<Record<string, string>> = { '~a': 'a', '~e': 'ɛ', '~i': 'ɪ', '~o': 'o̞', '~u': 'ʊ' };
for (const [weak, full] of Object.entries(FULL)) SOUNDS[weak] = { ...SOUNDS[full]! };

/** The e and the o of languages that have only one each, from close to open. */
const ONE_MID: Readonly<Record<string, string>> = { e: 'E', ɛ: 'E', o: 'O', ɔ: 'O' };
[SOUNDS.E, SOUNDS.O] = [{ ...SOUNDS['e̞']! }, { ...SOUNDS['o̞']! }];
/** Any letter for an e is right there. Where a script has two, the closer one is the usual one, unless it has one for just this case. */
const WITHIN_MID: Readonly<Record<string, Readonly<Record<string, number>>>> = { E: { e: 0.01, 'e̞': 0.01, ɛ: 0.02 }, O: { o: 0.01, 'o̞': 0.01, ɔ: 0.02 } };

const NASAL = '\u0303';
/** Soft consonants that have a letter in many scripts even where no vowel follows. Others are heard as hard ones there. */
const SOFT: Record<string, string> = { n: 'ɲ', l: 'ʎ', t: 'c', d: 'ɟ' };

/** The sounds of a phoneme, given the first letter of the one after it, and which soft consonants the script tells from hard ones even before an i. */
function soundsOf(plain: string, next: string, softBeforeI?: ReadonlySet<string>): string {
  if (plain.normalize('NFD').includes(NASAL)) return `${soundsOf(plain.normalize('NFD').replaceAll(NASAL, ''), next)} ɴ`;
  const beforeVowel = isVowelLike(next);
  // An i is soft by itself.
  const beforeI = next === 'i' || next === 'ɪ' || next === '~i';
  // As in "сеньор" and "фамилья", "セニョール" and "ファミリア".
  if (plain === 'ɲ' || plain === 'ʎ' || plain === 'c' || plain === 'ɟ') {
    const hard = { ɲ: 'n', ʎ: 'l', c: 't', ɟ: 'd' }[plain];
    return beforeI ? (softBeforeI?.has(plain) ? plain : hard) : beforeVowel ? `${hard} ʝ` : plain;
  }
  if (plain.endsWith('ʲ')) {
    const hard = plain.slice(0, -1);
    if (!beforeVowel && SOFT[hard]) return SOFT[hard];
    return (SPLIT[hard] ?? hard) + (beforeVowel && (!beforeI || softBeforeI?.has(plain)) ? ' ʲ' : '');
  }
  return SPLIT[plain] ?? plain;
}

/** Whether a weak vowel is spelled by its letter: "ə/e". */
function followsLetter(phonemes: readonly string[], at: number, follows: ScriptPack['follows']): boolean {
  const [sound, letter] = phonemes[at]!.split('/');
  if (!letter) return false;
  if (sound !== 'ə') return true;
  const next = phonemes[at + 1];
  return follows?.includes(`${letter}${next === undefined ? '$' : /^[ɹr]/.test(next) ? 'r' : ''}` as Written) ?? false;
}

/** Turns dictionary phonemes into segments, for a script as described by the others. */
export function toSegments(all: readonly string[], softBeforeI?: ReadonlySet<string>, { follows, oneMid }: Pick<ScriptPack, 'follows' | 'oneMid'> = {}): Segment[] {
  const phonemes = all.map((phoneme, at) => phoneme.replace(/^(.*)\/(.)$/, followsLetter(all, at, follows) ? '~$2' : '$1'));
  const first = phonemes.findIndex((phoneme) => phoneme.startsWith('ˈ'));
  const stress = first >= 0 ? first : phonemes.findIndex((phoneme) => phoneme.startsWith('ˌ'));
  return phonemes.flatMap((phoneme, at) => {
    const plain = stripStress(phoneme).replace('ː', '');
    const stressed = /^[ˈˌ]/.test(phoneme);
    const long = phoneme.endsWith('ː');
    const following = stripStress(phonemes[at + 1] ?? '');
    const next = following in FULL ? following : following.normalize('NFD')[0] ?? '';
    const sounds = soundsOf(plain, next, softBeforeI).split(' ').map((sound) => (oneMid && ONE_MID[sound]) || sound);
    const segments = sounds.map((sound, i): Segment => ({ sound, stressed, main: at === stress && i === 0, long }));
    // Many scripts write a long consonant twice.
    if (!long || isVowelLike(sounds[0]!)) return segments;
    const twin = sounds[0]!.endsWith('\u0361') ? 'affricate' : 'mn'.includes(sounds[0]!) ? 'nasal' : 'other';
    const first = segments.filter(({ sound }) => !isGlide(sound)).map((one): Segment => ({ ...one, twin }));
    return [...first, ...segments].map((one) => ({ ...one, long: false }));
  });
}

export const isSound = (sound: string): boolean => sound in SOUNDS;
export const isVowelLike = (sound: string): boolean => SOUNDS[sound]?.kind === 'vowel';
export const isGlide = (sound: string): boolean => sound === 'j' || sound === 'w' || sound === 'ɥ' || sound === 'ʲ' || sound === 'ʝ';

const MANNER_GAP = 0.45;
/** Pairs of manners that sound closer than two unrelated ones. */
const NEAR_MANNERS: Record<string, number> = {
  'affricate stop': 0.1,
  'approximant trill': 0.1,
  'affricate fricative': 0.3,
  'approximant lateral': 0.35,
  // Heard as either l or r by those who tell them apart.
  'approximant tap': 0.15,
  'stop weak': 0.15,
  'fricative weak': 0.1,
  'tap trill': 0.1,
  'lateral tap': 0.15,
};

function compute(a: Vowel | Consonant, b: Vowel | Consonant): number {
  if (a.kind === 'vowel' && b.kind === 'vowel') {
    return Math.min(
      1,
      0.6 * Math.abs(a.height - b.height) +
      0.45 * Math.abs(a.back - b.back) +
      // Rounding a front vowel makes it another one, as in "Tier" and "Tür". Back vowels are hardly ever told apart by it.
      (a.rounded === b.rounded ? 0 : Math.max(a.back, b.back) < 0.3 ? 0.3 : 0.1) +
      (a.glide === b.glide ? 0 : 0.1),
    );
  }
  if (a.kind === 'vowel' || b.kind === 'vowel') return 1;

  // h is close to x, which is made right in front of it, but not to sounds of the lips or the tip of the tongue.
  const next = [a, b].every(({ articulator }) => articulator === 'throat' || articulator === 'body');
  // An r is taken for an r wherever it is made.
  const rolled = [a, b].every(({ manner }) => manner === 'trill' || manner === 'tap');
  const moved = a.articulator === b.articulator || rolled ? 0 : next ? 0.1 : 0.35;
  const manner = a.manner === b.manner ? 0 : (NEAR_MANNERS[[a.manner, b.manner].sort().join(' ')] ?? MANNER_GAP);
  return Math.min(
    1,
    moved +
      0.3 * Math.abs(a.place - b.place) +
      manner +
      (a.voiced === b.voiced ? 0 : 0.25) +
      (a.hiss === b.hiss ? 0 : 0.4),
  );
}

/** The nasal after a vowel sounds nearly like any other one, most like the one it is made next to. */
const AFTER_NASAL_VOWEL: Readonly<Record<string, number>> = { ŋ: 0.05, n: 0.1, m: 0.15, ɲ: 0.15 };
/** Tells a soft consonant from one with a j of its own, as in "семя" and "семья", for scripts that write both. */
const SOFT_OR_J = 0.05;

/** No letter says exactly how a weak vowel sounds, not even the usual one. */
const WEAK = 0.15;
/** How much less it matters there which vowel a letter has. Has to be enough that no letter wins only for being rare. */
const PULL = 0.3;
/** A letter for the schwa itself is not the one that is written. */
const NOT_WRITTEN = 0.5;

const cache = new Map<string, number>();

/** How different two sounds are, from 0 (the same) to 1 (nothing in common). */
export function distance(a: string, b: string): number {
  if (a === b) return 0;
  const key = a < b ? `${a} ${b}` : `${b} ${a}`;
  let value = cache.get(key);
  if (value === undefined) {
    const [first, second] = [SOUNDS[a], SOUNDS[b]];
    if (!first || !second) throw new Error(`Unknown sound in ${key}`);
    const [weak, other] = a in FULL ? [a, b] : [b, a];
    if (!(weak in FULL)) value = compute(first, second);
    else if (other === 'ə') value = NOT_WRITTEN;
    else value = first.kind === 'vowel' && second.kind === 'vowel' && !isGlide(other) ? WEAK + PULL * compute(SOUNDS[FULL[weak]!]!, SOUNDS[other]!) : 1;
    value = WITHIN_MID[a]?.[b] ?? WITHIN_MID[b]?.[a] ?? value;
    if (a === 'ɴ' || b === 'ɴ') value = AFTER_NASAL_VOWEL[a === 'ɴ' ? b : a] ?? value;
    if (first !== second && (a === 'ʲ' || b === 'ʲ')) value = Math.max(value, SOFT_OR_J);
    cache.set(key, value);
  }
  return value;
}

const SOFT_GLIDE = 0.3;

/**
 * How much a soft consonant is heard before a vowel. It glides through a short i, which
 * goes unnoticed before a vowel like i and stands out the more the vowel differs from it.
 */
export const softening = (vowel: string): number => SOFT_GLIDE * distance('i', vowel);
