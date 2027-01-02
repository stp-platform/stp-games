import { dim, hex, type Paint, type V } from '../../../cities/mason';
import type { Site } from '../../../cities/street';
import { frame, row, sides } from '../parts/streets/architecture';
import type { Axis } from '../parts/streets/layout';
import type { Sites } from '../parts/streets/part';
import { kerbEnds, prop } from '../parts/streets/street';

type Wall = ReturnType<typeof frame>;
type Item = 'cross' | 'fence' | 'tree' | 'stall' | 'bin' | 'parapet' | 'rack' | 'timber' | 'terrace';
type Side = -1 | 1;
export type Run = [what: Item, side: Side, first: number, last: number, interval: number, setback: number, size?: number];
export type Strip = [first: number, last: number, side: Side, width: number, tint: number, edge?: number, raised?: boolean];

const iron = hex(0x1b292c), cap = hex(0x485656);
const green = hex(0x214c3e), shade = hex(0x152f2a), linen = hex(0xf2e4c8);
const stone = hex(0xbbb6a9), joints = hex(0x655f55);
const up: V = [0, 1, 0];

function draw(site: Site, kind: Item, f: Wall, size: number) {
  const { m, detail } = site;
  const { at, box, bar } = f;
  m.use('matte');
  if (kind === 'rack') {
    for (const k of sides) {
      box(iron, 0, .33, k * .51, .046, .79, .046, 'lrfb');
      bar(iron, 0, .71, k * .51, 0, .8, k * .41, .042);
    }
    box(iron, 0, .8, 0, .046, .046, .83, 'lru');
  } else if (kind === 'terrace') {
    // V525. Short lengths of timber step up the slope beside the tables.
    const oak = hex(0x815533);
    box(oak, -size / 2, .43, 0, .115, 1.12, .111, 'lrfu');
    box(oak, 0, .91, 0, size, .122, .13, 'ufd');
    box(hex(0x65422c), 0, .12, 0, size, .33, .13, 'uf');
    if (detail > 1) {
      box(oak, 0, .51, 0, size, .072, .086, 'uf');
      box(hex(0x533829), 0, .84, -.21, 1.23, .2, .31, 'frl');
      box(green, 0, 1, -.21, 1.19, .22, .31, 'uflr');
    }
  } else if (kind === 'timber') {
    box(hex(0x4b412f), 0, .25, 0, .21, .56, .21);
    if (detail > 1) box(joints, 0, .53, 0, .213, .04, .213, 'ulrfb');
  } else if (kind === 'bin') {
    m.turn(green, at(0, 0), [[.24, -.05], [.29, .89], [.31, .96], [.19, .98]], 7);
    m.turn(iron, at(0, .93), [[.23, 0], [0, 0]], 7);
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
    const h = cross ? .79 : 1.39;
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

// Kerbs, vegetation and continuous runs of metalwork follow the local grade. Distances are
// along the survey, offsets start at the kerb, never at the road centre.
// Keep the individual placements identifiable during the parcel survey.
export function placement(kind: 'kerb' | 'furniture' | 'shop', draw: (site: Site) => void) {
  return Object.assign(draw, { kind });
}

export function pavement([add, road]: Parameters<NonNullable<Sites['banks']>>, runs: Run[], strips: Strip[] = []) {
  const stations = [0];
  for (let i = 1; i < road.length; i++) stations.push(stations[i - 1] +
    Math.hypot(road[i][0] - road[i - 1][0], road[i][1] - road[i - 1][1]));
  for (const [kind, side, first, last, step, setback, size = step] of runs) {
    let i = 0;
    for (let s = first; s < last + .01; s += step) {
      while (i + 2 < road.length && stations[i + 1] <= s) i++;
      const a = road[i], b = road[i + 1];
      const length = stations[i + 1] - stations[i], t = (s - stations[i]) / length;
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const d = (side > 0 ? a[2] : 0) - a[4] + side * setback;
      const x = a[0] + t * dx - dz * d / length, z = a[1] + t * dz + dx * d / length;
      const radius = Math.min(setback * .85, 1.02);
      if (!clear(road, x, z, radius)) continue;
      const y = a[3] + t * (b[3] - a[3]) + Math.max(-.024, .156 - .12 * setback);
      const angle = Math.atan2(dz, dx) * 180 / Math.PI + (side > 0 ? 180 : 0);
      add([x, z], placement('furniture', site => {
        if (kind === 'tree') {
          prop(site, { at: [x, z], kind: 0, height: size, angle }, y, true);
          treeBed(site, 0, [x, z], y);
          return;
        }
        if (!site.detail || (site.detail < 2 && kind === 'bin')) return;
        draw(site, kind, frame(site, x, y, z, angle), size);
      }));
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
        add([x, z], placement('kerb', site => {
          if (!site.detail) return;
          const { m } = site;
          m.base = at(l, edge, 0);
          m.use('felt');
          const stripe = (tint: Paint, low: number, high: number, y: number, u = l, v = r) =>
            m.face(tint, up, at(u, edge + side * low, y), at(u, edge + side * high, y),
              at(v, edge + side * high, y), at(v, edge + side * low, y));
          stripe(hex(0x363939), -.29, -.16, .018);
          for (const [first, last, sign, w, tint, offset = .36, raised] of strips) {
            if (side !== sign || s >= last || s + r - l <= first) continue;
            const p = Math.max(l, first - stations[i]), q = Math.min(r, last - stations[i]);
            stripe(hex(tint), offset, offset + w, .006, p, q);
            stripe(dim(stone, .82), offset, offset + .13, .031, p, q);
            stripe(joints, offset + w, offset + w + .12, .017, p, q);
            if (raised) {
              const g = edge + side * (offset - .28);
              stripe(stone, offset - .28, offset + .1, .182, p, q);
              m.face(joints, [side * dz, 0, -side * dx], at(p, g, -.03), at(q, g, -.03),
                at(q, g, .182), at(p, g, .182));
              const firstJoint = Math.ceil((stations[i] + p) / 1.68) * 1.68 - stations[i];
              if (site.detail > 1) for (let u = firstJoint; u < q; u += 1.68)
                stripe(joints, offset - .28, offset + .1, .186, u, Math.min(q, u + .032));
            }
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
        }));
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
