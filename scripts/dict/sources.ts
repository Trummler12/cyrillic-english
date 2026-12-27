/** The pronunciations of each word; none for a foreign word that must not be taken for a compound. */
export type Dict = Map<string, string[]>;

export interface Dictionaries {
  /** By dialect. */
  dicts: Record<string, Dict>;
  /** How often words occur in running text, most frequent first. */
  counts: readonly (readonly [word: string, count: number])[];
}

export async function download(url: string): Promise<string[]> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} for ${url}`);
  return (await res.text()).split(/\r?\n/).filter(Boolean);
}

