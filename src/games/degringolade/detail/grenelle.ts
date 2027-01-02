import { hex, type Paint } from '../../../cities/mason';
import type { Site } from '../../../cities/street';
import { frame, limestone, row, shade, sides, slate, trim } from '../parts/streets/architecture';
import { building } from '../parts/streets/building';
import type { Point } from '../parts/streets/layout';
import type { Sites } from '../parts/streets/part';
import { texture } from '../parts/streets/surfaces';

const iron = hex(0x28272a), glass = hex(0x34404b), red = hex(0xbe292d);
const dark = hex(0x332120), oak = hex(0x804838);

function wall(site: Site, [x,z]: Point, [a,c]: Point) {
  const f = frame(site, (x+a)/2, 0, (z+c)/2, Math.atan2(c-z, a-x) * 180 / Math.PI);
  return { ...f, span: Math.hypot(a-x, c-z), tier: site.detail };
}
type Wall = ReturnType<typeof wall>;

function windowBay({ box, tier }: Wall, x: number, h: number, tall: number, width = 1.3) {
  box(glass, x, h, .046, width, tall, .056, 'f');
  if (tier < 2) return;
  const foot = h - tall / 2;
  box(trim, x, foot, .18, width + .18, .12, .31, 'fu');
  box(shade, x, foot + tall, .17, width + .28, .14, .32, 'fd');
  box(trim, x, h, .091, .078, tall, .06, 'f');
  box(iron, x, foot + .44, .241, width, .073, .064, 'f');
  if (tier === 3) {
    for (const k of sides)
      box(limestone, x + k * (width + .1) / 2, h, .15, .1, tall, .25, k < 0 ? 'fr' : 'fl');
    box(trim, x, h + tall * .21, .1, width, .064, .084, 'f');
    row(5, width, p => box(iron, x + p, foot + .2, .232, .042, .43, .057, 'f'));
  }
}

function balcony(f: Wall, u: number, y: number, w: number) {
  f.box(limestone, u, y, .45, w, .24, .93, 'fud');
  f.box(iron, u, y + .97, .87, w, .088, .084, 'fu');
  if (f.tier < 2) return;
  row(Math.ceil(w / (f.tier === 3 ? .19 : .41)), w, p =>
    f.box(iron, u + p, y + .5, .85, .05, .87, .067, 'f'));
  row(Math.ceil(w / 1.48), w, p => f.box(shade, u + p, y - .3, .32, .28, .4, .67, 'lrfd'));
}

// V315, G49R. Two dark entrances flank five narrower openings. The
// first portal has its own relief at node 1191424113. Ground level and
// cornice are interpolated across the less visible southern end.
function stoneFront(site: Site) {
  const f = wall(site, [-198.7,93.9], [-196.7,58]), half = f.span / 2;
  const { box, tier, at } = f;
  const axes = [1.95, 5.32, 8.76, 13.52, 15.85, 18.03, 20.21, 22.39, 24.57, 26.75, 28.93, 31.27, 34.21];
  for (const [i, offset] of axes.entries()) {
    const u = offset - half;
    if (i === 1 || i === 10) {
      box(i === 1 ? oak : iron, u, 1.97, .104, 2.31, 4.07, .19, 'flr');
      box(limestone, u, 4.09, .28, 2.85, .26, .55, 'fud');
      if (tier > 1) box(shade, u, 1.94, .23, .055, 3.91, .06, 'f');
    } else if (i !== 4) windowBay(f, u, 2.52, 1.9, 1.11);
    // The sculpted portal already carries the first window of no. 60.
    if (i !== 4 || tier < 2) windowBay(f, u, 6.64, 2.91, 1.43);
    windowBay(f, u, 10.94, 2.43, 1.48);
    if (tier < 2 || i % 2) continue;
    box(slate, u, 14.67, .29, 1.61, 1.88, .69, 'lrfu');
    box(glass, u, 14.72, .668, 1.29, 1.41, .09, 'f');
  }
  site.m.face(slate, f.out, at(-half,13.46,.51), at(half,13.46,.51), at(half,18,.02), at(-half,18,.02));
  for (const h of [4.44, 8.92, 13.48]) box(trim, 0, h, .28, f.span, .26, .56, 'fd');
  if (!tier) return;
  balcony(f, 22.39 - half, 9.43, 6.54);
  for (const i of [3,4,10,11]) balcony(f, axes[i] - half, 9.43, 1.87);
  if (tier >= 2) {
    row(9, 3.95, h => box(shade, 0, h + 2.22, .016, f.span, .041, .022, 'f'));
    for (const x of [11.33,17.05,27.86,32.58])
      row(19, 8.79, h => box(limestone, x - half, h + 8.93, .1, .49, .396, .23, 'fd'));
  }
}

function canvas(site: Site, f: Wall, h: number, colour: Paint, drop: number) {
  const { at, box, span } = f, w = span / 2;
  site.m.face(colour, [0,1,0], at(-w,h,.12), at(w,h,.12), at(w,h-.51,drop), at(-w,h-.51,drop));
  box(colour, 0, h - .64, drop, span, .29, .09, 'fud');
  box(dark, 0, h - .11, .085, span, .21, .21, 'fd');
  if (site.detail >= 2) for (const k of sides)
    f.bar(iron, k * (w - .1), h - .99, .12, k * (w - .1), h - .55, drop, .048);
}

// G49 and G49R. A pair of cafés turns from the boulevard onto rue de
// Grenelle. Each glazed projection is a separate mapped footprint.
function veranda(site: Site, f: Wall) {
  const { box, span } = f;
  box(dark, 0, 1.62, .07, span, 3.28, .13, 'f');
  box(glass, 0, 1.67, .142, span - .16, 2.36, .058, 'f');
  canvas(site, f, 3.48, red, 1.53);
  if (!site.detail) return;
  box(oak, 0, .5, .21, span, .13, .16, 'uf');
  const n = Math.ceil(span / 1.57);
  for (let i = 0; i <= n; i++)
    box(dark, span * (i / n - .5), 1.41, .21, .145, 2.86, .14, 'lrf');
}

function upper(site: Site, f: Wall, height: number, axes: number, east: boolean) {
  const { at, box, span, tier } = f;
  const base = 3.71, eaves = height - 2.51, floors = east ? 6 : 5;
  const step = (eaves - base) / floors;
  if (tier < 2) {
    for (let i = 0; i < axes; i += 3) {
      const count = Math.min(axes - i, 3), w = span / axes;
      box(limestone, (i + count / 2) * w - span / 2, (eaves + base) / 2, .047,
        count * w, eaves - base, .06, 'f');
      texture(site.m, 1, 1, count * 128 - 2, floors * 128 - 2);
    }
  } else row(axes, span, u => {
    for (let j = 0; j < floors; j++) {
      if (east && !j && span > 15 && u < .5 && u > -2) continue;
      windowBay(f, u, base + step * (j + .5), step * .68);
    }
    if (tier === 3) {
      box(limestone, u, eaves + .84, .34, 1.36, 1.69, .66, 'lrfu');
      box(glass, u, eaves + .86, .704, 1.14, 1.37, .08, 'f');
    }
  });
  box(trim, 0, eaves, .19, span, .24, .41, 'ufd');
  const w = span / 2;
  site.m.face(slate, f.out, at(-w,eaves,.36), at(w,eaves,.36), at(w,height,.026), at(-w,height,.026));
  if (east) balcony(f, 0, base + step, span + .18);
}

export const grenelle: NonNullable<Sites['envelope']> = (site, index, b, y, ground) => {
  if (index !== 94 && (index < 103 || index > 107)) return false;
  // In the original survey the three projecting glass rooms inherited
  // an estimated 18 m wall. Rebuild both sides of each shared seam.
  const low = index === 104 || index === 105 || index === 107;
  const height = low ? 3.51 : b.height;
  building(site, { ...b, height, fronts: undefined, rise: 0 }, y, new Map(), ground);
  if (index === 94) {
    stoneFront(site);
    // Two upper rows above the stone base follow the chamfer into
    // Grenelle. G49R shows dormers below the zinc ridge.
    for (const i of [9,10]) {
      const f = wall(site, b.rings[0][i+1], b.rings[0][i]), w = f.span / 2;
      row(i === 9 ? 7 : 1, f.span, u => {
        for (const h of [2.52,6.64,10.94]) windowBay(f, u, h, h < 4 ? 1.91 : 2.62);
        if (site.detail > 1) {
          f.box(slate, u, 14.55, .33, 1.7, 1.93, .65, 'lrfu');
          f.box(glass, u, 14.61, .678, 1.3, 1.48, .08, 'f');
        }
      });
      for (const h of [4.44,8.92,13.48]) f.box(trim, 0, h, .28, f.span, .26, .56, 'fd');
      site.m.face(slate, f.out, f.at(-w,13.46,.51), f.at(w,13.46,.51), f.at(w,18,.02), f.at(-w,18,.02));
    }
  } else if (low) {
    const ring = b.rings[0];
    for (const i of index === 104 ? [0,1] : index === 105 ? [1,2] : [0])
      veranda(site, wall(site, ring[i+1], ring[i]));
  } else if (index === 103) {
    upper(site, wall(site, [-195.6,41.1], [-194.3,17.7]), height, 8, false);
    upper(site, wall(site, [-197.8,43.3], [-195.6,41.1]), height, 1, false);
  } else {
    upper(site, wall(site, [-168.6,21.4], [-169.6,38.4]), height, 6, true);
    upper(site, wall(site, [-169.6,38.4], [-167.4,40.6]), height, 1, true);
    upper(site, wall(site, [-167.4,40.6], [-154.4,39.4]), height, 4, true);
    veranda(site, wall(site, [-169.6,38.4], [-167.4,40.6]));
  }
  return true;
};

// V553. One continuous return over the cut corner. The uprights and
// valance follow the bisectors so the three panes of cloth meet.
export function dominique(site: Site) {
  const corner: Point[] = [[-188.5,-163.2], [-185.5,-163.3], [-183.4,-165.8], [-182.9,-174.1]];
  const normals = [[.033, 1], [.479, .985], [.977, .389], [.998, .06]];
  const p = (i: number, d: number, h: number) =>
    [corner[i][0] + d * normals[i][0], h, corner[i][1] + d * normals[i][1]] as const;
  const { m } = site;
  const cloth = hex(0xc42735), deep = hex(0x891b2b);
  const foliage = hex(0x3e5231), petals = [0xc87594,0xf4d79d,0x8b557c].map(hex);
  for (let i = 0; i < 3; i++) {
    const f = wall(site, corner[i], corner[i+1]);
    if (i < 2) {
      f.box(dark, 0, 1.62, .22, f.span, 3.26, .34, 'f');
      f.box(glass, 0, 1.64, .41, f.span - .34, 2.56, .17, 'f');
    }
    const a = p(i, 2.73, 3.05), b = p(i+1, 2.73, 3.05);
    m.use('felt');
    m.face(cloth, [0, 1, 0], p(i, .27, 3.88), p(i+1, .27, 3.88), b, a);
    m.face(deep, [0,-1,0], a, b, p(i+1, .27, 3.88), p(i, .27, 3.88));
    m.face(cloth, f.out, a, b, p(i+1, 2.73, 2.64), p(i, 2.73, 2.64));
    if (!site.detail) continue;
    if (site.detail > 1) {
      m.bar(iron, p(i, 2.56, 0), p(i, 2.56, 3.15), .05);
      m.bar(iron, p(i, .42, 2.24), p(i, 2.56, 3.15), .052);
      m.use('satin', .83);
      const count = Math.ceil(f.span / .55);
      for (let j = 0; j < count; j++) {
        const t = (j + .5) / count;
        m.box(hex(0xffd190), [a[0] + t * (b[0] - a[0]), 2.58, a[2] + t * (b[2] - a[2])], [.1,.097,.101], 0, 'rfld');
      }
      m.use('matte');
    }
    f.box(dark, 0, 4.03, .53, f.span + .15, .36, .85, 'fdu');
    f.box(foliage, 0, 4.31, .69, f.span + .1, .32, .59, 'fdu');
    if (site.detail < 2) continue;
    row(Math.ceil(f.span / .43), f.span, (u, j) => {
      const h = 4.26 + .13 * Math.sin(j * 2.2);
      f.box(petals[j % 3], u, h, .99, .26, .22, .28, 'frld');
      if (site.detail === 3) f.box(foliage, u + .083, h + .27, .82, .31, .34, .26, 'lruf');
    });
  }
  if (site.detail < 1) return;
  const mast = [-179.4, 0, -164.49] as const;
  m.base = mast;
  m.box(iron, [-179.4, 1.16, -164.49], [.065, 2.42, .065]);
  m.use('felt');
  m.turn((i, j) => i && j % 2 ? cloth : deep, mast, [[1.28,2.11],[1.28,2.23],[0,2.54]], 8);
}
