/**
 * Shares further apart than this are not worth calling even. One step of the slider can move
 * several percent of the words, so with less the point would come and go as the other side changes.
 */
const CLOSE = 0.09;
/** Neither is it worth it where one side gets less than this. */
const NOTABLE = 0.01;
/**
 * Nobody notices one word in a hundred. Where the slider hardly changes anything over a long way, a mark
 * would otherwise jump from one end of it to the other.
 */
const SAME = 0.01;

/**
 * The minimum match at which a script would get about as many words as something else, if there is one.
 * Both functions give shares at a minimum. Of points that are practically as good, it is the highest,
 * as that sounds closest. Both sides are treated alike: where one is at its even point, the other
 * has one too, even if it always stays slightly behind.
 */
export function evenPoint(
  own: (min: number) => number, other: (min: number) => number, lowest: number, highest: number,
): number | null {
  const apart = Array.from({ length: highest - lowest + 1 }, (_, i) => {
    const [a, b] = [own(lowest + i), other(lowest + i)];
    return Math.min(a, b) >= NOTABLE ? Math.abs(a - b) : Infinity;
  });
  const smallest = Math.min(...apart);
  return smallest < CLOSE ? lowest + apart.findLastIndex((gap) => gap < CLOSE && gap <= smallest + SAME) : null;
}

/** Where a script would get about as many words as something else. */
export interface Mark {
  name: string;
  at: number;
  /** Of the other script, if its words are coloured. */
  hue?: number | undefined;
}

/** Marks at the same place, shown as one. */
export interface MarkGroup {
  names: string[];
  at: number;
  /** The hue of each part of it, or null for one without a colour. */
  parts: (number | null)[];
}

/** More parts than this can hardly be told apart, so only colours get more, of which there are few. */
const PARTS = 4;

/** Keeps parts of the same colour apart where possible, as they would look like a single one. */
function alternate(parts: readonly (number | null)[]): (number | null)[] {
  const left = [...Map.groupBy(parts, (part) => part).values()];
  const order: (number | null)[] = [];
  while (order.length < parts.length) {
    // The colour with the most parts left goes next, as it is the hardest to keep apart.
    const others = left.filter((same) => same.length > 0 && same[0] !== order.at(-1));
    const next = (others.length > 0 ? others : left).reduce((most, same) => (same.length > most.length ? same : most));
    order.push(next.pop()!);
  }
  return order;
}

/** Marks at the same place would hide each other. */
export function groupMarks(marks: readonly Mark[]): MarkGroup[] {
  return [...Map.groupBy(marks, ({ at }) => at)].map(([at, all]) => {
    const hues = all.flatMap(({ hue }) => (hue === undefined ? [] : [hue]));
    const plain = all.length - hues.length;
    // Which ones they are is in the tooltip. That there are some must show.
    const shown = Math.min(plain, Math.max(PARTS - hues.length, 1));
    return { at, names: all.map(({ name }) => name), parts: alternate([...hues, ...Array.from({ length: shown }, () => null)]) };
  });
}
