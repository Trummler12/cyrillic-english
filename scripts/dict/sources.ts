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


const FREQUENCIES = 'https://raw.githubusercontent.com/hermitdave/FrequencyWords/525f9b560de45753a5ea01069454e72e9aa541c6/content/2018';

/** How often words occur in subtitles, by the language code used there, most frequent first. */
export async function wordCounts(code: string): Promise<(readonly [word: string, count: number])[]> {
  return (await download(`${FREQUENCIES}/${code}/${code}_full.txt`)).map((line) => line.split(' ')).map(([word, count]) => [word!, Number(count)] as const);
}
