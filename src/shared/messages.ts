import type { Dialect } from './settings.ts';

/** Pronunciations per word; words the dictionary lacks are left out. */
export type Pronunciations = Record<string, string[]>;

/** The answer is null when the dictionary could not be loaded. */
export interface LookupRequest {
  type: 'lookup';
  dialect: Dialect;
  words: string[];
}

/** Lets the popup learn the current host without the "tabs" permission. */
export interface HostRequest {
  type: 'host';
}
