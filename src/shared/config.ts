/**
 * Values that shape what a user sees and that are a matter of taste, in one place for tuning.
 * What a user can choose is in `settings.ts`; the weights for comparing sounds are in `engine/phonetics.ts`.
 */

/** The ends of the slider for the minimum match, in percent. */
export const LOWEST_MATCH = 70;
export const HIGHEST_MATCH = 95;
/**
 * What a pair of dialect and script starts with: the highest minimum match at which enough running words
 * are still respelled. How many are enough is given here for some minimums, both in percent, and lies on a
 * straight line in between. The more demanding the minimum, the more words have to be left; the first one is
 * always good enough, as too much would be of no use to read below it. With fewer words, whole letters
 * vanish: in Russian Cyrillic, "nicht" and with it most of х. `npm run build:rarity` works out the values.
 */
export const ENOUGH_WORDS: readonly (readonly [min: number, share: number])[] = [[80, 0], [85, 75], [HIGHEST_MATCH, 90]];
/** Only for a pair whose value is not worked out yet. */
export const DEFAULT_MATCH = 85;

/**
 * How much rare letters are favoured: the start value and the end of the slider. Swaps come in one
 * after the other as it rises. For English in Russian Cyrillic: ц for "тс" and ья for "иа"
 * from 0.4 or 0.5, щи for "ши" from 0.7, ю for "у" and я for "а" from 0.8 or 0.9.
 */
export const DEFAULT_RARE = 0.5;
export const MOST_RARE = 1;
export const RARE_STEP = 0.1;
/** How many examples of swaps are shown below that slider. */
export const RARE_EXAMPLES = 3;

/** Strength of a colour in percent: what a new colour starts with, so that it shows at once, and the end of the slider. */
export const SUGGESTED_TINT = 35;
/** Chosen so that text with a contrast of 4.5:1 mostly keeps at least 3:1; see page.spec.ts. */
export const STRONGEST_TINT = 50;
/** What a colour starts with for a script in the letters of the page, where nothing else tells that a word is respelled. */
export const TINT_IN_SAME_LETTERS = STRONGEST_TINT;
/**
 * How much lighter and more colourful a colour makes dark text, which light pages have. At 0 it
 * hardly shows there. More costs contrast, above all on coloured buttons. Light text is not affected.
 */
export const DARK_TEXT_BOOST = 1.5;

/** Scripts that the introduction shows before the others: those that players of GeoGuessr come across most. */
export const SHOWN_FIRST = ['cyrillic', 'greek', 'kana', 'hangul', 'thai', 'devanagari'] as const;

/** A menu with more entries than this is folded, and how many it shows then. */
export const FOLD_ABOVE = 4;
export const SHOWN_WHEN_FOLDED = 3;
