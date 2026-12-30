/** In font sizes: how wide every character is. */
export const BLANK_WIDTH = 0.5;

/**
 * A font in which every character is an empty glyph. Text in it takes space and can be marked,
 * but there is nothing to see of it. Made by scripts/build-blank-font.ts.
 */
const DATA = 'AAEAAAAKAIAAAwAgT1MvMndhdTkAAACsAAAAYGNtYXAAIQBSAAABDAAAAChnbHlmAAAAAAAAATQAAAABaGVhZF8WQOUAAAE4AAAANmhoZWEDhgEQAAABcAAAACRobXR4AfQAAAAAAZQAAAAGbG9jYQAAAAAAAAGcAAAABm1heHAAAwACAAABpAAAACBuYW1lAOcQwAAAAcQAAAA+cG9zdP+fADIAAAIEAAAAIAADAfQBkAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABub25lAEAAIP//A4T/GgAAA4QA5gAAAAEAAAAAAfQCvAAAACAAAAAAAAEAAwAKAAAADAANAAAAAAAcAAAAAAAAAAEAAAAgABD//QAAAAEAAAAAAAEAAAABAADsYQymXw889QADA+gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAAIAAAAAAAAAAQAAA4T/GgAAAfQAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAEB9AAAAAAAAAAAAAAAAAAAAAEAAAACAAAAAAAAAAAAAgAAAAAAAAAAAAAAAAAAAAAAAAAEADYAAwABBAkAAQACAAAAAwABBAkAAgACAAIAAwABBAkABAACAAQAAwABBAkABgACAAYAQgBSAEIAQgAAAAMAAAAAAAD/nAAyAAAAAAAAAAAAAAAAAAAAAAAAAAA=';

/** Above and below the line, in font sizes. */
export interface Height {
  ascent: number;
  descent: number;
}

export const familyOf = ({ ascent, descent }: Height): string => `cyren-blank-${Math.round(ascent * 100000)}-${Math.round(descent * 100000)}`;

/** As high as the font it stands in for, or else its marks would stick out. From its bytes, as the page may forbid fonts from elsewhere. */
export function createBlankFont(view: Window & typeof globalThis, height: Height): FontFace {
  return new view.FontFace(familyOf(height), Uint8Array.from(atob(DATA), (char) => char.charCodeAt(0)), {
    ascentOverride: `${height.ascent * 100}%`,
    descentOverride: `${height.descent * 100}%`,
    lineGapOverride: '0%',
  });
}
