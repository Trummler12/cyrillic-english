// Rough letter tables, only good enough to test what several scripts do together.
import type { Grapheme } from '../../src/engine/script-pack.ts';

const table = (letters: Record<string, string>, penalty = 0): Grapheme[] =>
  Object.entries(letters).map(([text, sounds]) => ({ text, sounds, penalty }));

export const greek: Grapheme[] = table({
  π: 'p', μπ: 'b', τ: 't', ντ: 'd', κ: 'k', γκ: 'ɡ', φ: 'f', β: 'v', θ: 'θ', δ: 'ð', σ: 's', ζ: 'z', χ: 'x',
  μ: 'm', ν: 'n', λ: 'l', ρ: 'r', γ: 'j', τσ: 't͡ s', τζ: 'd͡ z', γγ: 'ŋ ɡ',
  α: 'a', ε: 'e', ι: 'i', ο: 'o', ου: 'u',
});

const VOWELS = ['a', 'i', 'u', 'e', 'o'];
const ROWS: Record<string, string> = {
  k: 'かきくけこ', ɡ: 'がぎぐげご', s: 'さ-すせそ', z: 'ざ-ずぜぞ', t: 'た--てと', d: 'だ--でど', n: 'なにぬねの',
  h: 'は--へほ', b: 'ばびぶべぼ', p: 'ぱぴぷぺぽ', m: 'まみむめも', r: 'らりるれろ', j: 'や-ゆ-よ', w: 'わ----',
};

export const hiragana: Grapheme[] = [
  ...table({ あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o', し: 'ɕ i', ち: 't͡ ɕ i', つ: 't͡ s u', ふ: 'f u', ん: 'n' }),
  ...Object.entries(ROWS).flatMap(([consonant, row]) =>
    [...row].flatMap((text, i) => (text === '-' ? [] : [{ text, sounds: `${consonant} ${VOWELS[i]}` }]))),
  // A consonant alone needs a vowel after it, which is heard.
  ...table({ く: 'k', ぐ: 'ɡ', す: 's', ず: 'z', と: 't', ど: 'd', ふ: 'f', ぶ: 'b', ぷ: 'p', む: 'm', る: 'r', しゅ: 'ɕ', ち: 't͡ ɕ' }, 0.3),
];
