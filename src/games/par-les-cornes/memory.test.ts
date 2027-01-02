// The text shared by the private race, the glacier and older installations.
import { expect, it } from 'vitest';
import { parseSaved } from '../../shell/saved';
import { after, fastest, recall, written } from './memory';
import * as previous from './v0.2.217';

const empty = { races: 0, best: {} };

it('imports the three v1 times in order and writes only the run that finished', () => {
  const first = recall('1;12;6543;;7001');
  expect(first).toEqual({ glacier: { races: 12, best: { tranquille: 6543, feroce: 7001 } }, meadow: empty });
  const second = after(first, 'vif', 74.65, 'meadow');
  expect(second.record).toBe(false);
  expect(written(second.memory)).toBe('2;12;6543;;7001;1;;7465;');
  const both = after(recall(written(second.memory)), 'feroce', 67.106, 'glacier');
  expect(both.record).toBe(true);
  expect(written(both.memory)).toBe('2;13;6543;;6711;1;;7465;');
  expect(fastest(both.memory.glacier)).toBe(6543);
  expect(fastest(both.memory.meadow)).toBe(7465);
  expect(fastest(first.meadow)).toBeUndefined();
});

it('recovers each field in its own place and gives each valid time a finish on its own run', () => {
  expect(recall('2;1;6543;5e3;7001;?;-1;5700;1234567')).toEqual({
    glacier: { races: 2, best: { tranquille: 6543, feroce: 7001 } },
    meadow: { races: 1, best: { vif: 5700 } },
  });
  expect(written(recall('2;100000;0;4000;;6;6500;0;7400'))).toBe('2;1;;4000;;6;6500;;7400');
  expect(written(recall('2;0;1;2;3;0;4;5;6'))).toBe('2;3;1;2;3;3;4;5;6');
});

it.each([
  '2;4;5000;6000;7000;8;8123;7456',
  '2;4;5000;6000;7000;;8;8123;7456;9100',
  '3;4;5000;6000;7000;8;8123;7456;9100',
  'future;☃ ;0001;stuff\n;;',
])('seals a wrong field count or unknown version without moving a single character (%s)', text => {
  const memory = recall(text);
  expect(memory).toEqual({ glacier: empty, meadow: empty, sealed: true, text });
  for (const run of ['glacier', 'meadow'] as const) {
    const kept = after(memory, 'vif', 50, run);
    expect(kept.record).toBe(false);
    expect(written(kept.memory)).toBe(text);
  }
});

it('keeps the longest v2 text under the per-game progress limit used by accounts', () => {
  let memory = recall('2;99999;;;;99999;;;');
  for (const run of ['glacier', 'meadow'] as const) {
    for (const level of ['tranquille', 'vif', 'feroce'] as const) {
      memory = after(memory, level, 9999.99, run).memory;
    }
  }
  const longest = written(memory);
  expect(longest).toBe('2;99999;999999;999999;999999;99999;999999;999999;999999');
  expect(longest).toHaveLength(55);
  expect(recall(longest)).toEqual(memory);
  const id = 'par-les-cornes', limit = 2_000;
  const read = (progress: string) => parseSaved(JSON.stringify({ version: 1, games: { [id]: { progress } } }))[id]?.progress;
  expect(longest.length).toBeLessThan(limit);
  expect(read(longest)).toBe(longest);
  expect(read('x'.repeat(limit))).toHaveLength(limit);
  expect(read('x'.repeat(limit + 1))).toBeUndefined();
});

it('rolls back to 0.2.217 without a write on v2, then reopens both runs intact', () => {
  const v1 = '1;12;6543;;7001', v2 = written(after(recall(v1), 'vif', 64.78, 'meadow').memory);
  const writes: string[] = [];
  let saved = v1;
  const progress = { get value() { return saved; }, set value(text: string) { writes.push(text); saved = text; } };
  previous.finish(progress, 'vif', 60);
  expect(writes).toEqual(['1;13;6543;6000;7001']);
  saved = v2;
  writes.length = 0;
  expect(previous.recall(saved)).toEqual({ ...empty, sealed: true });
  previous.finish(progress, 'tranquille', 50);
  expect(writes).toEqual([]);
  expect(saved).toBe(v2);
  expect(written(after(recall(saved), 'tranquille', 61).memory)).toBe('2;13;6100;;7001;1;;6478;');
});
