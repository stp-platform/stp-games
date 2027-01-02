/** The meadow, late morning. The same four files run down both fields and around the wood on the right. */
import { ease, type TrackSpec } from './ribbon';

const FORK = 740, MEET = 1220, FIRST = 1490, SECOND = 1560;
export const MEADOW = { fork: FORK, meet: MEET, first: FIRST, second: SECOND, baskets: SECOND + 46 } as const;

// Five metres between centres. The joint between two files is flat with zero slope on both sides.
const heights = [1, .76, .91, .74];
const lane = (a: number) => Math.floor(a / 5) + 2;
function phase(d: number, a: number) {
  switch (lane(a)) {
    case 0: return d / 12;
    case 1: return d / 8;
    case 2: { const beat = d % 32; return beat < 16 ? beat / 8 : (beat - 16) / 16; }
    default: return d / 20;
  }
}
function profile(a: number) {
  const i = lane(a);
  if (i < 0 || i > 3) return 0;
  const side = Math.abs(a / 5 + 1.5 - i);
  return ease((.5 - side) * 2.5) * heights[i];
}
const field = (from: number, to: number, way: string, high: number) => ({ from, to, way, long: 12, wide: 5, high, phase, profile });
const bank = { r: 11, angle: 23 };
const wood = { r: 11, angle: [[FORK, 0], [832, 30], [1120, 30], [MEET, 0]], out: [[FORK, 0], [835, .68], [1090, .36], [MEET, 0]], far: -.2 } as const;
const wide = { a0: -14, a1: 14 };
const pair = { a0: -21, a1: 21, way: 'home', big: true };
export const PRE_DES_BALLONS: TrackSpec = {
  id: 'pre-des-ballons', length: 1800, after: 130, easy: true, wind: .0036, fork: { crest: -6, bumps: 8 },
  turn: [[0, 0], [55, 0], [172, -24], [306, 12], [434, 12], [598, 25], [724, 0], [1220, 0], [1325, 28], [1460, -9], [1690, -9], [1780, 12]],
  drop: [[0, 12], [45, 24], [136, 19], [276, 18], [342, 13], [400, 22], [587, 17], [635, 14], [702, 19],
    [778, 20], [942, 17], [1100, 21], [1220, 16], [1330, 24], [1450, 14], [1695, 14], [1792, 12], [1870, 3]],
  ways: [
    {
      id: 'fields', drag: .001, from: 0, to: FORK, flat: [[0, 8], [74, 10], [644, 10], [FORK, 14]],
      left: { ...bank, out: [[0, .45], [99, -.32], [276, .9], [422, .32], [542, -.6], [680, .26]], far: [[0, .48], [110, -.72], [266, 1.2], [500, -.5], [700, .4]] },
      right: { ...bank, out: [[0, .38], [128, .85], [307, -.55], [425, .36], [576, .75], [724, .24]], far: [[0, -.2], [180, .78], [321, -.41], [458, .53], [660, .9]] },
    },
    {
      id: 'crest', from: FORK, to: MEET, off: [[FORK, -6], [920, -44], [1010, -44], [MEET, -6]], high: [[FORK, 0], [965, 12], [MEET, 0]],
      flat: [[FORK, 8], [850, 6], [1100, 6], [MEET, 8]],
      left: { ...bank, out: [[FORK, .26], [860, -.63], [1080, -.42], [MEET, .3]], far: -.78 }, right: { ...wood, out: 0, far: -.45 },
    },
    {
      id: 'moguls', drag: .0022, from: FORK, to: MEET, off: [[FORK, 8], [924, 49], [1030, 49], [MEET, 8]],
      flat: [[FORK, 6], [830, 10], [1120, 10], [MEET, 6]], left: wood,
      right: { ...bank, angle: [[FORK, 23], [868, 46], [1095, 46], [MEET, 23]], out: .3, far: .75 },
    },
    {
      id: 'home', drag: .0008, from: MEET, to: 1930, flat: [[MEET, 14], [1325, 9], [1450, 7], [1570, 7], [1650, 12], [1830, 12]],
      left: { ...bank, out: [[MEET, .3], [1360, 1.1], [1480, -.42], [1600, .28], [1760, .52]], far: [[1280, .74], [1480, -.4], [1600, .8], [1780, .4]] },
      right: { ...bank, out: [[MEET, .3], [1380, -.4], [1520, .26], [1670, .45], [1780, .16]], far: [[1250, .48], [1380, -.45], [1560, .64], [1800, .2]] },
    },
  ],
  kicks: [
    { ...wide, s: 346, long: 36, up: 3.8, way: 'fields' },
    { ...wide, s: 632, long: 33, up: 2.8, way: 'fields' },
    { ...pair, s: FIRST, long: 34, up: 4.3, landing: SECOND - 10 },
    { ...pair, s: SECOND, long: 32, up: 5.4, rebound: true },
  ],
  bumps: [field(72, 300, 'fields', .82), field(436, 590, 'fields', .96), field(834, 1118, 'moguls', 1.06)],
  gaps: [],
  gusts: [{ ...wide, s: 1380, long: 22, speed: 26, way: 'home' }],
};
