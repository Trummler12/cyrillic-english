import { availableParallelism } from 'node:os';
import { Worker } from 'node:worker_threads';
import type { Levels } from '../src/engine/levels.ts';
import type { Dialect, ScriptVariant } from '../src/shared/catalog.ts';

export interface Pair {
  dialect: Dialect;
  variant: ScriptVariant;
}

export interface Values {
  /** The minimum match that the pair starts with. */
  match: number;
  /** How well the script suits each word of the sample. */
  levels: Levels;
  /** What the letters of the script are worth in the dialect. */
  bonuses: Record<string, number>;
}

/** Works out the values of many pairs at once, in the order given. */
export async function letterValues(pairs: readonly Pair[]): Promise<Values[]> {
  const results: Values[] = [];
  let next = 0;
  // Each pair takes seconds, but half of the machine stays free for other work.
  const workers = Math.min(pairs.length, Math.max(1, Math.floor(availableParallelism() / 2)));
  await Promise.all(Array.from({ length: workers }, () => new Promise<void>((resolve, reject) => {
    const worker = new Worker(new URL('./letter-values-worker.ts', import.meta.url));
    let current = -1;
    const give = (): void => {
      current = next++;
      if (current < pairs.length) worker.postMessage(pairs[current]);
      else void worker.terminate().then(() => resolve());
    };
    worker.on('message', (values: Values) => {
      results[current] = values;
      give();
    });
    worker.on('error', reject);
    give();
  })));
  return results;
}
