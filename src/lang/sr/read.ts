/** "Write as you speak, and read as it is written": nearly every letter has one sound. */
const SOUNDS: Readonly<Record<string, string>> = {
  а: 'a', б: 'b', в: 'v', г: 'ɡ', д: 'd', ђ: 'dʑ', е: 'e', ж: 'ʒ', з: 'z', и: 'i', ј: 'j', к: 'k', л: 'l', љ: 'ʎ', м: 'm', н: 'n', њ: 'ɲ', о: 'o', п: 'p', р: 'r',
  с: 's', т: 't', ћ: 'tɕ', у: 'u', ф: 'f', х: 'x', ц: 'ts', ч: 'tʃ', џ: 'dʒ', ш: 'ʃ',
};
const VOWEL = /[аеиоу]/g;
/** An "р" that is a syllable of its own before any vowel, as in "срце", so that there is none to put the stress on. */
const FIRST_IS_R = /^[^аеиоу]*р(?![аеиоу])/;

/**
 * Never words of their own, but read as longer ones. "Енгл." often stands before a name, where its period looks like
 * the end of a sentence, and "др" has none.
 */
export const ABBREVIATIONS: ReadonlySet<string> = new Set('акад бр гђа гђица др енг енгл инж итал итд итсл мр новј нпр проф тзв'.split(' '));

/** Reads a word by its letters. They do not show the stress, but it is never on the last of two syllables. */
export function read(word: string): string | null {
  const stressed = (word.match(VOWEL) ?? []).length < 3 && !FIRST_IS_R.test(word) ? word.search(VOWEL) : -1;
  const sounds: string[] = [];
  for (let i = 0; i < word.length; i++) {
    const sound = word[i] === 'н' && /[кг]/.test(word[i + 1] ?? '') ? 'ŋ' : SOUNDS[word[i]!];
    if (!sound) return null;
    sounds.push(i === stressed ? `ˈ${sound}` : sound);
  }
  return sounds.join(' ');
}
