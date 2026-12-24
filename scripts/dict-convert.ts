import { isVowel } from '../src/engine/phonemes.ts';

const ARPABET: Record<string, string> = {
  AA: 'ɑː', AE: 'æ', AH: 'ʌ', AO: 'ɔː', AW: 'aʊ', AY: 'aɪ', EH: 'ɛ', EY: 'eɪ', IH: 'ɪ', IY: 'iː',
  OW: 'oʊ', OY: 'ɔɪ', UH: 'ʊ', UW: 'uː', B: 'b', CH: 'tʃ', D: 'd', DH: 'ð', F: 'f', G: 'ɡ', HH: 'h',
  JH: 'dʒ', K: 'k', L: 'l', M: 'm', N: 'n', NG: 'ŋ', P: 'p', R: 'ɹ', S: 's', SH: 'ʃ', T: 't',
  TH: 'θ', V: 'v', W: 'w', Y: 'j', Z: 'z', ZH: 'ʒ',
};

const STRESS: Record<string, string> = { '0': '', '1': 'ˈ', '2': 'ˌ' };

/** Stress marks sit directly on their vowel, as Britfone writes them. */
export function arpabetToIpa(phones: string[]): string {
  return phones
    .map((phone) => {
      const base = phone.replace(/\d$/, '');
      const digit = phone.slice(base.length);
      const mark = STRESS[digit] ?? '';
      // CMUdict merges three pairs of sounds that only stress keeps apart.
      if (base === 'ER') return digit === '0' ? 'ə ɹ' : `${mark}ɜː ɹ`;
      if (base === 'AH' && digit === '0') return 'ə';
      if (base === 'IY' && digit === '0') return 'i';
      const ipa = ARPABET[base];
      if (!ipa) throw new Error(`Unknown ARPAbet phone ${phone}`);
      return mark + ipa;
    })
    .join(' ');
}

export function britfoneToIpa(phones: string[]): string {
  return phones.map((p) => p.replace('ɐ', 'ʌ').replace(/^g$/, 'ɡ')).join(' ');
}

const BEFORE_R: Record<string, string> = { ɪ: 'ɪə', iː: 'ɪə', ɛ: 'ɛə', æ: 'æ', ʊ: 'ʊə', uː: 'ʊə' };

/**
 * Approximates a British pronunciation for words Britfone lacks: r only before
 * vowels, the vowels that r coloured, and the LOT and GOAT vowels. It cannot
 * know the words where British English has a long vowel, such as "bath".
 */
export function americanToBritish(ipa: string): string {
  const phones = ipa.split(' ');
  const out: string[] = [];
  phones.forEach((phone, i) => {
    const mark = /^[ˈˌ]/.exec(phone)?.[0] ?? '';
    const base = phone.slice(mark.length);
    const next = phones[i + 1];
    const afterNext = phones[i + 2];
    if (base === 'ɹ') {
      if (next && isVowel(next)) out.push(phone);
      return;
    }
    const closesSyllable = next === 'ɹ' && !(afterNext && isVowel(afterNext));
    if (closesSyllable && BEFORE_R[base]) out.push(mark + BEFORE_R[base]);
    else if (base === 'ɑː' && next !== 'ɹ') out.push(mark + 'ɒ');
    else if (base === 'oʊ') out.push(mark + 'əʊ');
    else out.push(phone);
  });
  return out.join(' ');
}
