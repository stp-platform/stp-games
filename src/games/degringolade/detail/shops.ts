import { dim, hex, mix, type Paint } from '../../../cities/mason';
import type { Site } from '../../../cities/street';
import { frame, row, sides } from '../parts/streets/architecture';
import type { Axis, Point } from '../parts/streets/layout';
import { placement } from './pavement';
import type { Sites } from '../parts/streets/part';

// Widths run from left to right as seen from the street. A d is a door
// of unit width. Only the adjacent construction sheet names the property.
export type Shop = [left: Point, right: Point, height: number, widths: string, paint: number, awning?: number, passage?: boolean];

// Only complete, coincident shop walls can replace the generic ground floor.
export type FittedSites = Sites & {
  shopfronts?: Shop[];
  keepDistantBands?: boolean;
  junctions?: (exits: number[][]) => NonNullable<Sites['banks']>;
};

const pane = hex(0x21343b), iron = hex(0x232b2d), brass = hex(0xd7af69), cream = hex(0xf3e6c8);
const swatches = [0x115747, 0x214665, 0x872a30, 0x212934, 0x694032, 0x608379, 0xb87536, 0xe3d7bd, 0x067d44, 0x71353b, 0xca2634, 0x6a91bb, 0xc2a16b].map(hex);

function shade(site: Site, f: ReturnType<typeof frame>, x: number, h: number, width: number, cloth: Paint) {
  const { m, detail } = site;
  const n = detail === 3 ? Math.max(1, Math.round(width / .72)) : 1;
  const tip = (u: number) => f.at(x + u, h - .52, 1.36);
  const root = (u: number) => f.at(x + u, h, .49);
  row(n, width, (u, i) => {
    const t = i % 2 ? dim(cloth, .87) : cloth;
    const a = u - width / n / 2, b = u + width / n / 2;
    m.face(t, [0, 1, 0], root(a), root(b), tip(b), tip(a));
    m.face(dim(t, .61), [0, -1, 0], tip(a), tip(b), root(b), root(a));
  });
  f.box(cloth, x, h - .616, 1.35, width, .2, .084, 'lrfbd');
  if (detail === 3) for (const k of sides) {
    const t = x + k * (width / 2 - .073);
    f.bar(iron, t, h - 1.11, .42, t, h - .59, 1.33, .042);
  }
}

function joinery(site: Site, f: ReturnType<typeof frame>, h: number, width: number, widths: string,
  paint: Paint, canopy: number | undefined, passage: boolean) {
  const { m, detail } = site, { at, out, box } = f;
  const bottom = h * .16, top = h * .78;
  const flat = (colour: Paint, left: number, right: number, low: number, high: number, d: number) =>
    m.face(colour, out, at(left, low, d), at(right, low, d), at(right, high, d), at(left, high, d));
  const half = width * .5;
  m.use('wood');
  flat(pane, -half, half, -.52, h, .27);
  flat(paint, -half, half, -.54, bottom, .31);
  flat(paint, -half, half, top, h, .32);
  if (!detail) return;
  box(mix(paint, cream, .18), 0, h, .411, width + .064, .097, .32, 'lrfud');
  if (canopy !== undefined) shade(site, f, 0, top + .31, width, swatches[canopy]);
  const total = [...widths].reduce((n, code) => n + (code === 'd' ? 1 : +code), 0);
  let left = -half;
  const stile = (x: number) => box(paint, x, top / 2, .39, .148, top + .23, .23, 'lrf');
  stile(-half + .074);
  for (const [i, code] of [...widths].entries()) {
    const door = code === 'd', w = (door ? 1 : +code) * width / total, x = left + w / 2;
    const colour = passage && i === widths.length - 1 ? hex(0xa2382a) : paint;
    const lo = left + .105, hi = left + w - .105;
    left += w;
    stile(left - .074);
    if (door) flat(dim(pane, .56), lo, hi, -.06, bottom + .09, .332);
    if (detail < 2) continue;
    box(dim(paint, .61), x, top, .396, w, .109, .244, 'fd');
    if (passage && i === widths.length - 1) {
      flat(colour, lo, hi, top, h, .35);
      for (const k of sides) box(colour, x + k * (w * .5 - .09), h / 2, .43, .16, h, .2);
      flat(dim(iron, .22), lo, hi, .01, top, .361);
      continue;
    }
    if (door) {
      box(colour, x, .3, .375, w - .15, .61, .087, 'fu');
      box(brass, x + w * .25, 1.13, .432, .055, .44, .075);
      if (w > 1.56) box(colour, x, top / 2, .4, .083, top, .114);
    } else {
      box(colour, x, bottom, .407, w - .064, .111, .22, 'fud');
      if (w > 2.22) box(colour, x, (top + bottom) / 2, .326, .053, top - bottom, .103);
    }
    const foot = door ? .56 : bottom;
    flat(dim(pane, .49), lo, hi, top - .38, top, .294);
    flat(mix(pane, cream, .17), lo, hi, foot + .01, foot + .13, .298);
    if (detail === 3) {
      for (const v of [top - .43, h - .11, top + .123])
        box(passage ? brass : dim(colour, .69), x, v, .407, w - .08, .045, .09, 'fud');
      for (const k of sides) box(dim(colour, .66), x + k * (w * .5 - .176), .26, .36, .047, .37, .084);
      if (passage) {
        box(cream, x, h - .01, .72, .18, .13, .16);
        f.bar(iron, x, h + .14, .36, x, h + .08, .72, .039);
      }
    }
  }
}

export function foot([x, z]: Point, road: Axis[]) {
  let best = Infinity, y = 0;
  for (let i = 1; i < road.length; i++) {
    const [a, b, , low] = road[i - 1], [u, v, , high] = road[i];
    const dx = u - a, dz = v - b;
    const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)));
    const d = (a + dx * t - x) ** 2 + (b + dz * t - z) ** 2;
    if (d < best) {
      best = d;
      y = low + (high - low) * t;
    }
  }
  return y;
}

export function shops([add, road]: Parameters<NonNullable<Sites['banks']>>, fronts: Shop[]) {
  for (const [[x, z], [u, v], h, widths, paint, awning, passage = false] of fronts) {
    const centre: Point = [(x + u) / 2, (z + v) / 2], y = foot(centre, road);
    const angle = Math.atan2(v - z, u - x) * 180 / Math.PI;
    // Clear the recessed ground-floor stonework, including its sill.
    const span = Math.hypot(u - x, v - z), width = span - .18;
    const left = centre[0] - (v - z) * .17 / span, front = centre[1] + (u - x) * .17 / span;
    add(centre, placement('shop', site =>
      joinery(site, frame(site, left, y, front, angle), h, width, widths, swatches[paint], awning, passage)));
  }
}
