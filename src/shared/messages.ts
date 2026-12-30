import type { Dialect, ScriptVariant } from './catalog.ts';

/** Pronunciations per word; words the dictionary lacks are left out. */
export type Pronunciations = Record<string, string[]>;

/** The answer is null when the dictionary could not be loaded. */
export interface LookupRequest {
  type: 'lookup';
  dialect: Dialect;
  words: string[];
}

/** Asks for the letters of a script, as only the background knows all scripts. */
export interface LettersRequest {
  type: 'letters';
  variant: ScriptVariant;
  dialect: Dialect;
}

/** Asks a tab for its address, which avoids the "tabs" permission. Only its topmost document answers. */
export interface AddressRequest {
  type: 'address';
}

/** A frame asks for the address of the page it is on, which it cannot see itself. The answer is null if nothing runs there. */
export interface PageAddressRequest {
  type: 'page-address';
}

/** The page was left out or taken in again, which its frames have to follow. */
export interface PageChange {
  type: 'page-changed';
}

/** Asks a page or frame for the selected text as it is shown, with the respelled words. The answer is null if nothing runs there or nothing is respelled. */
export interface SelectionRequest {
  type: 'selection';
  /** What the browser takes for the selected text. */
  text: string;
}

/** A bubble came up in a frame, so the page has to hide its own: it may not notice that the pointer went into the frame. */
export interface FrameBubble {
  type: 'frame-bubble';
}
