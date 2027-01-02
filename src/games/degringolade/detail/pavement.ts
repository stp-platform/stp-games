import { dim, hex, type Paint, type V } from '../../../cities/mason';
import type { Site } from '../../../cities/street';
import { frame, row, sides } from '../parts/streets/architecture';
import type { Axis } from '../parts/streets/layout';
import type { Sites } from '../parts/streets/part';
import { kerbEnds, prop } from '../parts/streets/street';

type Wall = ReturnType<typeof frame>;
type Item = 'post' | 'cross' | 'fence' | 'cycle' | 'lamp' | 'tree' | 'pot' | 'bench' | 'tables' | 'stall' | 'bin' | 'rail' | 'parapet';
type Side = -1 | 1;
export type Run = [what: Item, side: Side, first: number, last: number, interval: number, setback: number, size?: number];
export type Strip = [first: number, last: number, side: Side, width: number, tint: number, edge?: number];

const iron = hex(0x1b292c), cap = hex(0x485656), blue = hex(0x325776), crimson = hex(0x902d35);
const green = hex(0x214c3e), shade = hex(0x152f2a), oak = hex(0xa47745), linen = hex(0xf2e4c8);
const stone = hex(0xbbb6a9), joints = hex(0x655f55);
const up: V = [0, 1, 0];

function cycle({ m, detail }: Site, f: Wall, colour: Paint) {
  const { at, box, bar } = f;
  for (const k of sides) {
    const centre = k * .53;
    const p = (i: number, r: number, z: number) => {
      const a = i * Math.PI / 6;
      return at(centre + r * Math.cos(a), .36 + r * Math.sin(a), z);
    };
    for (let i = 0; i < 12; i++) {
      for (const side of sides) {
        const z = side * .023;
        m.face(iron, [f.out[0] * side, 0, f.out[2] * side],
          p(i, .36, z), p(i + 1, .36, z), p(i + 1, .308, z), p(i, .308, z));
      }
      if (detail === 3 && i % 2 === 0) m.bar(cap, p(i, .33, 0), at(centre, .36), .012);
    }
    bar(colour, centre, .36, 0, k * .28, .79, 0, .044);
    bar(colour, centre, .36, 0, 0, .32, 0, .045);
    bar(colour, k * .28, .79, 0, 0, .32, 0, .055);
  }
  bar(colour, -.28, .79, 0, .28, .79, 0, .049);
  box(iron, -.28, .86, 0, .23, .09, .15);
  bar(iron, .28, .78, 0, .27, 1.07, 0, .038);
  box(iron, .27, 1.07, 0, .044, .046, .56);
}

function cafe({ m, detail }: Site, f: Wall, variant: number) {
  const { at, box } = f;
  const paint = [crimson, green, blue][variant % 3];
  box(iron, 0, .38, 0, .094, .78, .094);
  m.turn(linen, at(0, .74), [[.38, 0], [.38, .058], [0, .058]], detail > 2 ? 8 : 5);
  for (const k of sides) {
    box(paint, k * .56, .44, 0, .41, .09, .44);
    box(paint, k * .75, .77, 0, .063, .24, .43);
    for (const d of sides) {
      box(oak, k * .75, .44, .19 * d, .05, .95, .05);
      box(oak, k * .38, .21, .19 * d, .05, .43, .05);
    }
  }
}

function draw(site: Site, kind: Item, f: Wall, size: number, n: number) {
  const { m, detail } = site;
  const { at, box, bar } = f;
  m.use('matte');
  if (kind === 'post') {
    box(iron, 0, .46, 0, .104, 1.08, .104);
    if (detail > 1) m.turn(cap, at(0, .97), [[.084, 0], [.086, .078], [0, .131]], 5);
  } else if (kind === 'cycle') cycle(site, f, [crimson, cap, blue, green][n % 4]);
  else if (kind === 'tables') cafe(site, f, n);
  else if (kind === 'lamp') {
    box(iron, 0, size / 2, 0, .109, size + .17, .109);
    box(iron, 0, .39, 0, .2, .95, .2);
    bar(iron, 0, size - .55, 0, 0, size, .89, .078);
    box(iron, 0, size, 1.16, .07, .075, .65);
    box(cap, 0, size - .12, 1.43, .35, .26, .47);
    box(linen, 0, size - .28, 1.43, .29, .081, .39, 'lrfbd');
  } else if (kind === 'bin') {
    m.turn(green, at(0, 0), [[.24, -.05], [.29, .89], [.31, .96], [.19, .98]], 7);
    m.turn(iron, at(0, .93), [[.23, 0], [0, 0]], 7);
  } else if (kind === 'pot') {
    box(hex(0x955333), 0, .24, 0, .75, .54, .53);
    box(hex(0xc17950), 0, .49, 0, .82, .11, .57);
    for (const k of sides) m.turn(j => j ? hex(0x586d2a) : shade, at(.18 * k, .45, 0),
      [[.22, 0], [.37, .3], [.2, .65 + k * .11], [0, .77 + k * .11]], 5);
    if (detail === 3) row(7, .71, (u, i) => box(i % 3 ? crimson : linen, u, .98 + .1 * Math.cos(i), .24, .12, .12, .14));
  } else if (kind === 'stall') {
    box(shade, 0, 1.07, 0, size, .68, .73);
    box(green, 0, 1.44, 0, size + .024, .13, .86);
    if (detail > 1) {
      box(cap, 0, 1.33, .38, .21, .048, .065);
      for (const k of sides) box(iron, k * size * .37, .82, 0, .063, .63, .81);
    }
  } else if (kind === 'parapet') {
    box(stone, 0, .35, 0, size, .92, .48);
    box(linen, 0, .86, 0, size, .16, .58);
  } else {
    const cross = kind === 'cross';
    const h = cross ? .79 : kind === 'rail' ? 1 : 1.39;
    box(iron, -size / 2, h * .5, 0, .084, h + .15, .084);
    for (const v of [h, .16]) box(iron, 0, v, 0, size + .02, .062, .072, 'ufbd');
    if (detail > 1 && cross) {
      for (const k of sides) bar(iron, k * size / 2, .16, 0, -k * size / 2, h, 0, .04);
    } else if (detail > 1) row(Math.round(size / (detail === 2 ? .37 : .19)), size, u =>
      box(iron, u, (h + .16) / 2, 0, .037, h - .16, .044, 'lrfb'));
  }
}

// Leave the inside of turns open, including the second arm at a bend.
function clear(road: Axis[], x: number, z: number, radius: number) {
  for (let i = 1; i < road.length; i++) {
    const [a, b, width, , left] = road[i - 1];
    const dx = road[i][0] - a, dz = road[i][1] - b;
    const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)));
    const d = (z - b) * dx - (x - a) * dz < 0 ? left : width - left;
    if ((a + t * dx - x) ** 2 + (b + t * dz - z) ** 2 < (d + radius) ** 2) return false;
  }
  return true;
}

// Instance the street furniture in the local district mesh. Distances are
// along the survey, offsets start at the kerb, never at the road centre.
export function pavement([add, road]: Parameters<NonNullable<Sites['banks']>>, runs: Run[], strips: Strip[] = []) {
  const stations = [0];
  for (let i = 1; i < road.length; i++) stations.push(stations[i - 1] +
    Math.hypot(road[i][0] - road[i - 1][0], road[i][1] - road[i - 1][1]));
  for (const [kind, side, first, last, step, setback, size = step] of runs) {
    let i = 0;
    for (let s = first, n = 0; s < last + .01; s += step, n++) {
      while (i + 2 < road.length && stations[i + 1] <= s) i++;
      const a = road[i], b = road[i + 1];
      const length = stations[i + 1] - stations[i], t = (s - stations[i]) / length;
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const d = (side > 0 ? a[2] : 0) - a[4] + side * setback;
      const x = a[0] + t * dx - dz * d / length, z = a[1] + t * dz + dx * d / length;
      const radius = kind === 'cycle' ? .94 : kind === 'post' ? .16 : Math.min(setback * .85, 1.02);
      if (!clear(road, x, z, radius)) continue;
      const y = a[3] + t * (b[3] - a[3]) + Math.max(-.024, .156 - .12 * setback);
      const angle = Math.atan2(dz, dx) * 180 / Math.PI + (side > 0 ? 180 : 0);
      add([x, z], site => {
        if (kind === 'tree' || kind === 'bench') {
          prop(site, { at: [x, z], kind: kind === 'tree' ? 0 : 2, height: size, angle }, y, true);
          return;
        }
        if (!site.detail || (site.detail < 2 && (kind === 'cycle' || kind === 'tables' || kind === 'bin' || kind === 'pot'))) return;
        draw(site, kind, frame(site, x, y, z, angle), size, n);
      });
    }
  }

  for (let i = 0; i + 1 < road.length; i++) {
    const a = road[i], b = road[i + 1], length = stations[i + 1] - stations[i];
    const dx = (b[0] - a[0]) / length, dz = (b[1] - a[1]) / length;
    const ends = kerbEnds(road, i, a, b);
    const at = (u: number, d: number, h: number): V => [a[0] + u * dx - d * dz, a[3] + (b[3] - a[3]) * u / length + h, a[1] + u * dz + d * dx];
    for (const side of sides) {
      const [from, to] = ends[side < 0 ? 0 : 1];
      const edge = (side < 0 ? 0 : a[2]) - a[4];
      for (let start = from; start < to - .1; start += 10) {
        const l = start, r = Math.min(to, l + 10), s = stations[i] + l;
        const [x, , z] = at((l + r) / 2, edge, 0);
        add([x, z], site => {
          if (!site.detail) return;
          const { m } = site;
          m.base = at(l, edge, 0);
          m.use('felt');
          const stripe = (tint: Paint, low: number, high: number, y: number, u = l, v = r) =>
            m.face(tint, up, at(u, edge + side * low, y), at(u, edge + side * high, y),
              at(v, edge + side * high, y), at(v, edge + side * low, y));
          stripe(hex(0x363939), -.29, -.16, .018);
          for (const [first, last, sign, w, tint, offset = .36] of strips) {
            if (side !== sign || s >= last || s + r - l <= first) continue;
            const p = Math.max(l, first - stations[i]), q = Math.min(r, last - stations[i]);
            stripe(hex(tint), offset, offset + w, .006, p, q);
            stripe(dim(stone, .82), offset, offset + .13, .031, p, q);
            stripe(joints, offset + w, offset + w + .12, .017, p, q);
          }
          if (site.detail < 2) return;
          // Stone joints wrap over the lip and down the riser. The dark
          // contact line is visible from a kart even at a grazing angle.
          const normal: V = [side * dz, 0, -side * dx];
          for (let u = l + .61; u < r - .04; u += 1.18) {
            stripe(joints, 0, .29, .136, u, u + .036);
            const d = edge - .018 * side;
            m.face(joints, normal, at(u, d, 0), at(u, d, .13), at(u + .036, d, .13), at(u + .036, d, 0));
          }
        });
      }
    }
  }
}

// The radial bars are drawn by the shared stonework. Give them a
// recessed bed of earth and a square cast surround on these streets.
export function treeBed({ m, detail }: Site, kind: number, [x, z]: [number, number], y: number) {
  if (kind || !detail) return;
  m.base = [x, y, z];
  m.use('matte');
  m.box(cap, [x, y - .02, z], [2.12, .084, 2.12], 0, 'u');
  m.box(hex(0x635038), [x, y + .021, z], [1.96, .009, 1.96], 0, 'u');
  if (detail === 3) for (const k of sides) m.box(iron, [x + k, y + .026, z], [.06, .042, 2.09], 0, 'lru');
}

