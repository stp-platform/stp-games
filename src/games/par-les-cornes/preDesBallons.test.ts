import { expect, it } from 'vitest';
import { LEVELS } from './levels';
import { PRE_DES_BALLONS, MEADOW } from './preDesBallons';
import { createRace, idle, stand, step, type Race } from './race';
import { buildTrack, heightAt, waysAt } from './ribbon';
import { RIDER_IDS } from './riders';
import { raceOfHand } from './testHands';

const run = buildTrack(PRE_DES_BALLONS);
const finish = run.ways.at(-1)!;

it('cuts four distinct files into the same snow the skis touch, with a smooth line on the left of the wood', () => {
  expect(run.length).toBe(1800);
  const field = run.ways[0], start = field.bumps[0].from;
  const peaks = (a: number) => Array.from({ length: 48 }, (_, i) => i + 8).filter((d) => {
    const h = heightAt(field, start + d, a);
    return h > heightAt(field, start + d - 1, a) && h > heightAt(field, start + d + 1, a);
  });
  expect([-7.5, -2.5, 2.5, 7.5].map(peaks)).toEqual([[12, 24, 36, 48], [8, 16, 24, 32, 40, 48], [8, 16, 32, 40, 48], [20, 40]]);
  const [crest, moguls] = waysAt(run, 955);
  expect(crest.bumps).toHaveLength(0);
  expect(crest.p[3 * (955 - crest.from) + 1]).toBeGreaterThan(moguls.p[3 * (955 - moguls.from) + 1] + 10);
  expect(moguls.bumps).toHaveLength(1);
  expect(waysAt(run, MEADOW.meet)).toEqual([finish]);
});

it('puts every craft back on rising snow and then between the baskets, including a slow approach and a blast', () => {
  for (const id of RIDER_IDS) for (const vs of [13, 25, 39]) for (const a of [-8, 0, 8]) {
    const race = createRace(run, [id], 1), [r] = race.riders;
    race.time = 60;
    stand(race, 0, { way: finish.index, s: MEADOW.first - 12, vs, a, gauge: 1 });
    const cmd = { ...idle(), low: true, turbo: vs === 39 };
    const sequence: string[] = [];
    for (let i = 0; i < 600 && r.s < MEADOW.baskets; i++) {
      step(race, [cmd]);
      for (const event of race.events) {
        if (event.id === 'jump') sequence.push(String(r.kick?.s));
        if (event.id === 'land') {
          sequence.push('land');
          expect(heightAt(finish, r.s, r.a)).toBeGreaterThan(1);
          expect(heightAt(finish, r.s + 1, r.a)).toBeGreaterThan(heightAt(finish, r.s, r.a));
        }
      }
    }
    expect(sequence, [id, vs, a].join(' ')).toEqual([String(MEADOW.first), 'land', String(MEADOW.second)]);
    expect(r.s).toBeGreaterThanOrEqual(MEADOW.baskets);
    expect(r.air).toBe(true);
    expect(Math.abs(r.a)).toBeLessThan(6);
    expect(r.over).toBeGreaterThan(10);
  }
});

it('lets a faster skier really go by in the air between take-off and landing', () => {
  const race = createRace(run, ['tuba', 'banquise'], 2), [one, two] = race.riders;
  race.time = 60;
  stand(race, 0, { way: finish.index, s: MEADOW.first - 5, vs: 33, a: -2 });
  stand(race, 1, { way: finish.index, s: MEADOW.first - 1, vs: 24, a: 2 });
  const down = { ...idle(), low: true };
  let behind = false;
  for (let i = 0; i < 150; i++) {
    step(race, [down, down]);
    if (one.air && two.air && one.s < two.s && one.rank === 1) behind = true;
    if (behind && one.rank === 0) break;
  }
  expect(behind).toBe(true);
  expect(one.air && two.air && one.s > two.s && one.over > 1 && two.over > 1).toBe(true);
  expect(race.events).toContainEqual({ id: 'pass', seat: 0, n: 0 });
});

it('keeps moving with the thumb held all the way to either side', () => {
  for (const id of RIDER_IDS) for (const steer of [-1, 1]) for (const low of [true, false]) {
    const race = createRace(run, [id], 1), me = race.riders[0];
    const held = { ...idle(), low, steer };
    while (me.finish === null && race.time < 150) step(race, [held]);
    expect(me.finish, [id, steer, low].join(' ')).not.toBeNull();
    expect(me.clears).toBe(2);
    expect(me.rescues).toBe(0);
  }
});

const median = (times: number[]) => {
  times.sort((a, b) => a - b);
  return (times[times.length / 2 - 1] + times[times.length / 2]) / 2;
};

for (const [level, config] of Object.entries(LEVELS)) it(`brings all five home by either route and rewards tricks at ${level}`, () => {
  const routes = new Set<string>(), child: number[] = [], adult: number[] = [], plain: number[] = [];
  let passes = 0, airbornePairs = 0;
  const see = ({ events, riders }: Race) => {
    const me = riders[0];
    if (me.s > 850 && me.s < 860) routes.add(run.ways[me.way].spec.id);
    for (const e of events) {
      if (e.id !== 'pass') continue;
      const ahead = riders[e.seat];
      if (!ahead.air) continue;
      passes++;
      if (riders.some(r => r.air && r.way === ahead.way && ahead.s > r.s && ahead.s - r.s < 2)) airbornePairs++;
    }
  };
  for (let seed = 1; seed <= 48; seed++) {
    for (const [who, style, times] of [['weak', 'steers', child], ['good', 'all', adult], ['good', 'steers', plain]] as const) {
      const { time, race } = raceOfHand(who, style, seed, config, 'sacha', seed % 2 === 0, run, see);
      times.push(time);
      while (race.time < 130 && race.riders.some((r) => r.finish === null)) step(race, [idle(), null, null, null, null]);
      for (const r of race.riders) {
        expect(r.finish).not.toBeNull();
        expect(r.clears).toBe(2);
        expect(r.rescues).toBe(0);
      }
    }
  }
  expect(routes).toEqual(new Set(['crest', 'moguls']));
  expect(passes).toBeGreaterThan(0);
  expect(airbornePairs).toBeGreaterThan(0);
  expect(Math.abs(median(child) - 80)).toBeLessThan(5);
  expect(Math.abs(median(adult) - 65)).toBeLessThan(5);
  expect(median(plain) - median(adult)).toBeGreaterThan(4);
}, 60_000);
