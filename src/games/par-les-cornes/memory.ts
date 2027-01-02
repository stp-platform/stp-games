/** One finish count and three best times per run. Times are in hundredths, empty until the first finish at that level. */
import type { Level } from './levels';

type Run = 'glacier' | 'meadow';
interface Results {
  readonly races: number;
  readonly best: Readonly<Partial<Record<Level, number>>>;
}
export type Memory = Readonly<Record<Run, Results>> & (
  { readonly sealed?: false } | { readonly sealed: true; readonly text: string }
);

const ORDER: readonly Level[] = ['tranquille', 'vif', 'feroce'];
const MOST = 999_999, MAX_RACES = 99_999;
const number = (field = '') => /^\d{1,6}$/.test(field) ? Number(field) : 0;

/** V1 trusted its leading count even with the wrong number of times. Never shift a time into another level. */
function results([count, ...times]: readonly string[] = [], legacy = false): Results {
  const best: Partial<Record<Level, number>> = {};
  if (times.length === ORDER.length) ORDER.forEach((level, i) => {
    const time = number(times[i]);
    if (time) best[level] = time;
  });
  const races = number(count);
  return { races: Math.max(legacy || races <= MAX_RACES ? races : 0, Object.keys(best).length), best };
}

export function recall(text = ''): Memory {
  if (!text) return { glacier: results(), meadow: results() };
  const [version, ...fields] = text.split(';');
  if (version === '1') return { glacier: results(fields, true), meadow: results() };
  if (version === '2' && fields.length === 8) {
    return { glacier: results(fields.slice(0, 4)), meadow: results(fields.slice(4)) };
  }
  // An unknown version or a broken boundary between runs is never overwritten.
  return { glacier: results(), meadow: results(), sealed: true, text };
}

const fieldsOf = ({ races, best }: Results) => [Math.min(races, MAX_RACES), ...ORDER.map(level => best[level] ?? '')];
/** Written only at a finish. V2 is 2;C;Ct;Cv;Cf;B;Bt;Bv;Bf (at most 55 characters). */
export function written(memory: Memory): string {
  return memory.sealed ? memory.text : ['2', ...fieldsOf(memory.glacier), ...fieldsOf(memory.meadow)].join(';');
}

/** The quickest time on this run across all three levels. */
export function fastest({ best }: Results): number | undefined {
  const times = Object.values(best);
  return times.length ? Math.min(...times) : undefined;
}

/** A finish counts even if its time will not fit. Only beating an existing time sets a record. */
export function after(memory: Memory, level: Level, seconds: number, run: Run = 'glacier'): { memory: Memory; record: boolean } {
  if (memory.sealed) return { memory, record: false };
  const previous = memory[run], time = Math.round(seconds * 100), old = previous.best[level];
  const races = Math.min(previous.races + 1, MAX_RACES);
  const better = time > 0 && time <= MOST && (old === undefined || time < old);
  const best = better ? { ...previous.best, [level]: time } : previous.best;
  return { memory: { ...memory, [run]: { races, best } }, record: better && old !== undefined };
}
