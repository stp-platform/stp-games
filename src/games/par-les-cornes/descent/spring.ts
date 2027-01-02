/** The valley under the balloons. Bunting strung between larches, snow on the shady side of the branches. */
import type { SceneLook } from '../../../gl3d/types';
import { MEADOW } from '../preDesBallons';
import { chance, read, type Way } from '../ribbon';
import { banner, chalet, fan, pole, spot } from './decor';
import { look as dusk, SUN } from './light';
import type { Carver, Decorate } from './ridge';
import { mix } from './tailor';

export const spring: SceneLook = {
  whole: true,
  mood: {
    ...dusk.mood!,
    key: { direction: SUN, color: [1.92, 1.74, 1.48], soft: .12 },
    sky: [.52, .71, .97], bounce: [.52, .54, .68],
    rim: { direction: [-.52, .34, -.78], color: [1.2, .95, .81] },
    haze: { color: [.58, .72, .92], density: .002, start: 50, most: .78, sun: [.52, .32, .12] },
    backdrop: { top: [.006, .16, .56], middle: [.1, .56, .98], bottom: [1, .78, .65], horizon: .44 },
    vignette: .08,
  },
};

const FLAGS = [0xfe295a, 0xffb416, 0x09cdce, 0x912fe0];
const { PI, sin } = Math;
function bunting(o: Carver, way: Way, s: number, wide: number, high: number) {
  const [x, y, z, heading] = spot(way, s, 0);
  o.put(x, y, z, 0, -heading, 0);
  for (const side of [-1, 1]) o.paint(0x894324).ring(.14, -1, .1, high + .35, 6, 0, side * wide);
  const dip = (u: number) => high - sin(u * PI) * 1.45;
  o.net(12, 1, (u, v) => [(u * 2 - 1) * wide, dip(u) - v * .1, 0], 0x563244, true);
  const n = 20;
  for (let i = 0; i < n; i++) {
    const u = (i + .5) / n;
    o.net(1, 1, (x, y) => {
      const f = u + (x - .5) * (1 - y) * .94 / n;
      return [(f * 2 - 1) * wide, dip(f) - y * 1.32, y * (.28 + .12 * sin(i))];
    }, FLAGS[i % 4], true, .26);
  }
}

function fir(o: Carver, [x, y, z]: number[], height: number, seed: number, detailed: boolean) {
  const sides = detailed ? 8 : 5;
  o.put(x, y, z, .04 * sin(seed * 2), seed, .05 * sin(seed), height);
  o.paint(0x633434).ring(.04, -.25, .025, .38, 4);
  const green = mix(0x042943, 0x086358, chance(seed, 3, 49));
  for (let j = 0; j < 3; j++) {
    const y = .12 + .21 * j, radius = .24 - .058 * j;
    o.paint(mix(green, 0x8cca79, .09 * j)).ring(radius, y, 0, y + .48, sides, .32);
    if (detailed || j !== 1) o.paint(0xd6ecff).ring(radius * .75, y + .075, 0, y + .52, sides, .46);
  }
}

export const meadowDecor: Decorate = (o, way, from, to, fine, few) => {
  const { id } = way.spec, here = (s: number) => s >= from && s < to, branch = id === 'crest' || id === 'moguls';
  const step = few ? 10 : 7;
  for (let s = Math.ceil(from / step) * step; s < to; s += step) {
    for (const side of [-1, 1]) {
      const inner = branch && side === (id === 'crest' ? 1 : -1);
      if (inner && (s < MEADOW.fork + 70 || s > MEADOW.meet - 70)) continue;
      if (chance(s, side, 3) < (inner ? .96 : .82)) {
        const d = 2 + chance(s, side, 2) * 9;
        fir(o, spot(way, s, side * 99, -.7, d), 5 + 7 * chance(s, side, 1), s + 3 * side, fine);
        if (!inner && (few ? s % 30 === 0 : s % 3)) fir(o, spot(way, s, side * 99, -1, 13 + .5 * d), 7 + d, s + side, false);
      }
      if (fine && s % 3 === 0) {
        // Small clumps of saffron and purple at the snow line.
        const [x, y, z] = spot(way, s, side * 99, 0, .85);
        o.put(x, y, z);
        for (let j = 0; j < 4; j++) {
          const h = .28 + .16 * sin(s + j);
          o.paint(0x438135).ring(.07, -.15, .03, h, 4, 0, j * .17, .25 * sin(j));
          o.paint(j % 2 ? 0xffaa0a : 0xac31ed).ring(.04, h - .09, .135, h + .09, 5, 0, j * .17, .25 * sin(j));
        }
      }
    }
  }
  for (let s = Math.ceil(from / 12) * 12; s < to; s += 12) {
    if (s > 1800 || few && s % 24) continue;
    const color = id === 'crest' ? FLAGS[2] : id === 'moguls' ? FLAGS[0] : FLAGS[(s / 12) % 4];
    for (const side of [-1, 1]) {
      if (branch && (s < MEADOW.fork + 24 || s > MEADOW.meet - 24) && side === (id === 'crest' ? 1 : -1)) continue;
      const high = way.kicks.find((k) => k.s >= s && k.s - s < k.long);
      pole(o, spot(way, s, side * 99, 0, .22), 2.2 + (high?.up ?? 0), 0xfff2d0, color, side);
    }
  }
  if (here(38)) bunting(o, way, 38, 12, 9);
  if (here(414)) bunting(o, way, 414, 14, 12);
  if (here(788)) bunting(o, way, 788, read(way.flat, 48) + 1, 7);
  if (here(739)) {
    // Two ways round the wood. The blue chevrons point at the crest, the pink at the moguls.
    const [x, y, z, angle] = spot(way, 739, 0);
    o.put(x, y, z, 0, -angle, 0);
    for (const side of [-1, 1]) o.paint(0x563244).ring(.16, -.2, .14, 7.5, 5, 0, 14 * side);
    o.box(0, 7, 0, 28, .1, .1);
    o.put(x + 2, y + 7, z);
    for (const side of [-1, 1]) {
      o.paint(0x221a4b).box(side * 1.32, 0, 0, 2.65, 2, .12);
      for (const sign of [-1, 1]) o.paint(side < 0 ? 0x27fce2 : 0xff3063, 'matte', .6)
        .box(side * 1.34, .34 * sign, .09, 1.38, .44, .08, 0, -side * sign * .55);
    }
  }
  if (here(1270)) bunting(o, way, 1270, 15, 10);
  if (here(1740)) bunting(o, way, 1740, 15, 10);
  for (const s of [268, 483, 948, 1045, 1300, 1440, 1706, 1774, 1820]) {
    if (!here(s)) continue;
    const side = branch ? id === 'crest' ? -1 : 1 : s % 4 ? 1 : -1;
    // A little stone foundation follows the hillside under the front of the house.
    const p = spot(way, s, side * 99, -.25, 7);
    o.put(p[0], p[1], p[2], 0, .6 * side + PI / 2).paint(0x686582).box(0, -3, 0, 8, 5, 6.65);
    chalet(o, p, .6 * side + PI / 2, 1.55, s);
  }
  for (const s of [22, 29, 1250, 1254, 1786, 1791, 1796, 1802, 1807, 1812]) {
    if (here(s) && (!few || s % 2)) for (const e of [-1, 1]) fan(o, spot(way, s, e * 99, 0, 1), PI + e * 1.2, s * 3 + e);
  }
  if (here(1800)) banner(o, way, 1800, 14, 8, 0xffffff, 0x23203e, true);
};
