import { expect, it, vi } from 'vitest';
import { preparePart } from '../../../core/parts';
import { createOpenings } from '../../../shell/loading/opening';
import { createCity } from '../../../cities/city';
import { course } from '../parts/streets/course';
import { section } from '../testStreets';
import { detail } from '../detail/load';
import { buildTrack } from '../track';
import game from '../index';
import { localReview } from './local';
import { optional } from '../parts/streets/optional';

it('keeps extra sections out of ordinary play and both controls', () => {
  expect(game.meta.weight ?? 'light').toBe('light');
  for (const param of ['', 'etoile', 'opera', 'bogus', 'iles&facade=A', 'montmartre&facade=B', 'invalides&facade=A']) {
    const review = localReview('paris=' + param);
    expect(review.drawing !== undefined).toBe(param === 'etoile' || param === 'opera');
    expect(review.parts.some(name => name.includes('-rues-') || name.endsWith('-plan'))).toBe(false);
  }
});

for (const key of ['iles', 'montmartre', 'invalides'] as const) {
  const id = `paris-${key}` as const;
  const selected = localReview('paris=' + key);
  const extra = optional(id);
  const count = key === 'montmartre' ? 3 : 2;

  it(id + ' starts without extras and retries only the missing optional file', async () => {
    expect(extra.id).toBe(id);
    expect(extra.names).toHaveLength(new Set(extra.names).size);
    expect(extra.names.every(n => n.startsWith(id + '-') || n.startsWith('paris-rues-'))).toBe(true);
    for (const name of extra.names) {
      expect(game.meta.parts!.only).toContain(name);
    }
    const choice = await course(id, count, extra);
    const loaded = new Map<string, unknown>();
    const requested: string[] = [];
    const gap = id + '-fond2';
    let release!: () => void;
    const wait = new Promise<void>(resolve => { release = resolve; });
    let missing = true;
    const openings = createOpenings({
      async ensure(name) {
        requested.push(name);
        if (missing && name === 'degringolade/' + gap) { await wait; return false; }
        return true;
      },
      isReady: async () => true,
      isLarge: () => false,
    }, vi.fn(), {
      has: (_, name) => loaded.has(name),
      async load(_, name) {
        const value = name === id ? choice : await section(name);
        loaded.set(name, value);
        return preparePart(value, async next => {
          await openings.askPart('degringolade', next);
          return loaded.get(next);
        });
      },
    });
    await openings.askPart('degringolade', id);
    const simple = choice.ready!;
    expect(simple.theme.id).toBe('streetsB');
    expect(requested).toEqual(selected.parts.filter(n => !extra.names.includes(n)).map(n => 'degringolade/' + n));
    const pending = simple.refine!();
    expect(simple.refine!()).toBe(pending);
    expect(choice.ready).toBe(simple);
    expect(requested.slice(count + 2)).toEqual(extra.names.map(n => 'degringolade/' + n));
    release();
    expect(await pending).toBeUndefined();
    expect(choice.ready).toBe(simple);
    expect(openings.part('degringolade', gap).peek()).toBe('waiting');
    missing = false;
    const before = requested.length;
    const complete = await simple.refine!();
    expect(requested.slice(before)).toEqual(['degringolade/' + gap]);
    expect(complete?.theme.id).toBe('streetsDetail');
    expect(complete?.circuit).toBe(simple.circuit);
    expect(choice.ready).toBe(complete);
    expect(choice.ready?.refine).toBeUndefined();
    expect(await choice.prepare(async () => { throw Error('Refetched on rematch'); })).toBe(complete);
    const study = await detail(key, await section(id + '-sites') as Parameters<typeof detail>[1]);
    expect(complete!.place.landmarks.length).toBe(study.sites.length + study.skyline!.length);
    const city = createCity(complete!.place, complete!.theme, buildTrack(complete!.circuit));
    expect(city.build(0, 3).model.indices.length).toBeGreaterThan(0);
  });

  it(id + ' discards malformed rows and resumes cancelled preparation on a later grid', async () => {
    const choice = await course(id, count, extra);
    let malformed = true;
    const simple = (await choice.prepare(async name => {
      const value = await section(name);
      if (malformed && name === id + '-rues1') {
        const rows = (value as unknown[]).slice();
        rows[0] = [[1e5, [1], [1], [0, 5], 'f', [], [], -1, '-', 8, 0]];
        return rows;
      }
      return value;
    }))!;
    expect(choice.grid).toBe(simple);
    expect(await simple.refine!()).toBeUndefined();
    malformed = false;
    let checks = 0;
    expect(await simple.refine!(() => ++checks < 2)).toBeUndefined();
    expect(choice.ready).toBe(simple);
    const complete = await simple.refine!(() => true);
    expect(complete?.theme.id).toBe('streetsDetail');
    expect(choice.grid).toBe(simple);
    expect(complete?.circuit).toBe(simple.circuit);
  });

  it(id + ' rejects fractional and unknown facade flags before switching the grid', async () => {
    const choice = await course(id, count, extra);
    let flags = 2 ** 22;
    const base = (await choice.prepare(async name => {
      const part = await section(name);
      if (name !== id + '-plan') return part;
      const [map, rows] = structuredClone(part) as [unknown, (unknown[][] | null)[]];
      const first = rows.find(row => row?.length)!;
      first[0][9] = flags;
      return [map, rows];
    }))!;
    for (flags of [2 ** 22, -1, .5]) {
      expect(await base.refine!()).toBeUndefined();
      expect(choice.ready).toBe(base);
    }
  });

  it(id + ' keeps the original circuit on rejection or a mismatched map', async () => {
    const choice = await course(id, count, extra);
    let reject = true;
    const basic = (await choice.prepare(async name => {
      if (name === id + '-plan') {
        if (reject) throw Error('No connection');
        return section(key === 'iles' ? 'paris-invalides-plan' : 'paris-iles-plan');
      }
      return section(name);
    }))!;
    expect(await basic.refine!()).toBeUndefined();
    reject = false;
    expect(await basic.refine!()).toBeUndefined();
    expect(choice.ready).toBe(basic);
  });
}
