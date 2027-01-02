import { dim, hex, type Paint, type V } from '../../../cities/mason';
import type { Site } from '../../../cities/street';
import { frame, gilt, limestone, recess, row, shade, sides, slate, trim } from '../parts/streets/architecture';
import type { Sites } from '../parts/streets/part';
import type { FittedSites } from './shops';
import type { Tools } from './tools';
import type { prop } from '../parts/streets/street';
import { foliage } from '../parts/streets/surfaces';
import { fronts } from './invalidesShops';

type Wall = ReturnType<typeof frame>;
const lead = hex(0x34435c), darkGold = hex(0xa76e24), leaf = hex(0xffda72);
const iron = hex(0x202825), ochre = hex(0xb49c7b), clipped = hex(0x42562b);

function statue(site: Site, f: Wall, u: number, h: number, d: number, s: number, paint: Paint) {
  site.m.turn((j, i) => j === 0 || i === 3 ? dim(paint, .69) : paint, f.at(u, h, d),
    [[s * .22, 0], [s * .16, .13 * s], [s * .11, .47 * s], [s * .17, .72 * s],
      [s * .063, .8 * s], [s * .1, .93 * s], [0, s]], 6);
  f.bar(paint, u - .15 * s, h + .72 * s, d, u + .1 * s, h + .47 * s, d + .17 * s, .082 * s);
}

// DV-L. Blue lead between the gilded ribs, raised cartouches, a
// projecting gallery and the separate ball beneath the cross.
function cover(site: Site, y: number, x: number, z: number) {
  const { m } = site, centre = [x, y, z] as const;
  m.use('satin');
  const shell: [number, number][] = [[13.79, 48], [13.5, 54], [12.26, 59], [9.91, 64.44], [6.52, 69], [4.48, 71.42]];
  // V1404. One dark facet and one gilded rib per segment at distance.
  // Use the same curve as the close view through the whole Fabert turn.
  if (site.detail < 2) {
    m.turn((_, i) => i % 2 ? leaf : lead, centre, shell, 32);
    m.turn(leaf, centre, [[4.48, 71.42], [5.21, 73.57], [4.34, 74.24]], 12);
    m.turn(lead, centre, [[3.14, 84.31], [.62, 96.82], [0, 97.47]], 8);
    return;
  }
  m.turn((_, i) => i % 4 === 0 || i % 4 === 3 ? gilt : lead, centre, shell, 64);
  row(16, 360, a => {
    const f = frame(site, x, y, z, a);
    for (const [h, d, r] of [[52.56, 13.76, .9], [57.31, 12.96, .82], [61.87, 11.29, .67], [66.27, 8.88, .48]]) {
      m.turn(leaf, f.at(0, h, d), [[0, -1.23 * r], [.96 * r, -.1], [.68 * r, .4], [0, r]], 5);
      for (const k of sides) f.bar(gilt, k * .18, h - .82, d + .09, k * 1.4 * r, h + .61, d - .21, .27);
    }
    f.box(gilt, 0, 72.1, 4.29, .51, 1.87, .63);
    f.box(iron, 0, 74.63, 4.48, .11, 1.34, .13);
  });
  m.turn((i) => i % 2 ? darkGold : leaf, centre, [[4.32, 71.1], [4.7, 72.93], [5.18, 73.34],
    [5.17, 73.95], [4.14, 74.24]], 24);
  m.turn(iron, centre, [[4.54, 75.15], [4.54, 75.31]], 24);
  row(8, 360, a => {
    const f = frame(site, x, y, z, a);
    for (const k of sides) m.turn(gilt, f.at(k * 1.23, 0, 3.3), [[.32, 74.29], [.21, 74.62], [.19, 80.1], [.34, 80.52]], 6);
    for (let i = 0; i < 6; i++) {
      const p = (j: number) => f.at(1.11 * Math.cos(j * Math.PI / 6), 79.32 + 1.21 * Math.sin(j * Math.PI / 6), 3.49);
      m.bar(leaf, p(i), p(i + 1), .24);
    }
    f.box(gilt, 0, 81.17, 3.32, 3.24, .52, 1.4);
    statue(site, f, 1.38, 81.42, 3.19, 2.19, leaf);
    f.bar(gilt, 0, 84.01, 3.41, 0, 96.73, .52, .2);
  });
  m.turn(lead, centre, [[3.14, 84.31], [.59, 96.82], [0, 97.47]], 8);
  m.turn(gilt, centre, [[.43, 96.6], [1.32, 97.38], [1.32, 98.4], [0, 99.37]], 12);
  m.use('stone');
}

function drums(site: Site, y: number, x: number, z: number) {
  row(16, 360, a => {
    const f = frame(site, x, y, z, a);
    for (const [h, r, width] of [[29.44, 16.4, 2.58], [40.67, 15.41, 2.56]]) {
      for (const k of sides) f.box(trim, k * width / 2, h + 2.96, r, .23, 5.88, .57, 'lrf');
      f.box(shade, 0, h - .13, r, width + .88, .48, .96);
      f.box(recess, 0, h + 2.68, r - .08, width - .21, 5.68, .14, 'f');
      f.box(ochre, 0, h + 2.76, r + .01, .11, 5.64, .14, 'lrf');
    }
    f.box(trim, 0, 36, 16.55, 3.47, .44, 1.16);
    f.box(shade, 0, 39.82, 16.06, 6.17, .45, .83);
    f.box(trim, 0, 47.2, 15.61, 4.52, .32, .76);
    f.box(dim(gilt, .84), 3.05, 49.11, 15.07, .22, 2.43, .21);
  });
}

function portico(site: Site, y: number, x: number, z: number, a: number) {
  const f = frame(site, x, y, z, a);
  for (const side of sides) {
    const g = frame(site, x, y, z, a + side * 90);
    // W5531204. Return bays in the projecting wings.
    g.box(limestone, -side * 9, 13, 23.95, 30.12, 26, 1.41);
    for (const h of [1, 13.25, 25.51]) g.box(trim, -side * 9, h, 24.6, 30.52, .65, 1.27);
    row(5, 29.75, u => {
      const p = -side * 9 + u;
      for (const h of [3.17, 15.98]) {
        g.panel(1, p, h, 24.79, 3.42, 7.14);
        g.box(trim, p, h + 7.35, 24.86, 4.06, .49, .94, 'lrfud');
        g.box(shade, p, h - .18, 24.84, 3.91, .47, .86, 'lrfud');
      }
    });
    f.box(hex(0x717e3b), side * 24, .07, 73, 27, .14, 82);
    for (const u of [10.72, 37.23]) f.box(clipped, side * u, .51, 73, 1.04, 1.11, 81);
    f.box(clipped, side * 24, .51, 113.65, 27, 1.11, 1.04);
  }
  for (let i = 0; i < 5; i++) f.box(limestone, 0, .17 + i * .29, 28.17 - i * .34, 22.9, .32, 3.17);
  for (const k of sides) {
    for (const h of [3.16, 16.11]) {
      const u = 13.63 * k;
      for (const j of sides) {
        f.box(trim, u + j * 2.13, h + 3.72, 25.36, .44, 7.69, .81);
        f.box(limestone, u + j * 3.97, h + 4.09, 25.21, 1.19, 10.92, .78);
      }
      f.box(shade, u, h + 7.84, 25.38, 5.66, .57, 1.87);
      f.box(ochre, k * 5.11, h + 3.77, 25.38, 2.24, 7.5, .54);
      statue(site, f, k * 5.11, h + .39, 25.87, 6.26, trim);
    }
    f.bar(trim, k * 10.69, 27.33, 28.4, 0, 31.56, 28.4, .67);
    for (let i = 0; i < 6; i++) f.box(trim, k * (i + .5) * 1.49, 28.19, 28.11, .71, 2.14 - .32 * i, .54);
  }
  f.peak(ochre, 0, 27.15, 28.03, 10.7, 4.16);
  row(30, 22, u => f.box(trim, u, 26.08, 28.07, .36, .56, .66, 'lrfd'));
  for (const k of sides) row(7, 79, u => {
    site.m.turn(clipped, f.at(k * 13.39, 0, 73 + u), [[1.51, 0], [1.53, .3], [.21, 4.35], [0, 4.4]], 9);
  });
}

// W25614885, IV-P and IV-R. A horse facing right, in relief under
// the round arch. The blank plinth rests on the upper window heads.
function portal(site: Site, y: number) {
  // Clear the old hipped roof at its widest point, 7.6 m from centre.
  const f = frame(site, 20.75, y, 150.76, -175.75);
  const { m } = site;
  f.box(limestone, 0, 19.64, 2.76, 20.77, 10.47, 4.58);
  for (const k of sides) {
    f.box(limestone, k * 8.53, 7.32, 2.27, 6.45, 14.71, 4.74);
    f.panel(1, k * 7.65, 2.19, 4.67, 3.16, 7.3);
    f.peak(trim, k * 7.65, 9.6, 4.83, 1.83, 1.35);
    f.box(recess, k * 7.65, 12.78, 4.76, 1.96, 1.97, .26);
    f.box(trim, k * 7.65, 14.24, 4.92, 8.84, .68, 1.24);
    f.box(hex(0x758344), k * 39, .03, 50, 36, .1, 73);
    f.box(clipped, k * 21.4, .49, 50, 1.21, .96, 74);
  }
  for (const u of [-6.81, 0, 6.81]) {
    f.box(recess, u, 17.85, 5.14, 3.08, 5.07, .14);
    for (const k of sides) f.box(trim, u + k * 1.68, 17.84, 5.26, .31, 5.37, .58);
    f.box(shade, u, 20.56, 5.22, 4.01, .41, .83);
    f.box(ochre, u, 17.78, 5.32, .19, 5.01, .29);
  }
  const p = (i: number, r: number, d: number) => f.at(Math.cos(i * Math.PI / 24) * r, 20.26 + Math.sin(i * Math.PI / 24) * r, d);
  for (let i = 0; i < 24; i++) {
    m.face(ochre, f.out, f.at(0, 20.26, 5.14), p(i, 10.83, 5.14), p(i + 1, 10.83, 5.14));
    m.face(i % 2 ? limestone : trim, f.out, p(i, 10.61, 5.51), p(i, 12, 5.87), p(i + 1, 12, 5.87), p(i + 1, 10.61, 5.51));
    for (const r of [10.46, 12.03]) m.bar(trim, p(i, r, 5.86), p(i + 1, r, 5.86), .37);
    m.face(slate, [0, 1, 0], p(i, 12, 5.87), p(i + 1, 12, 5.87), p(i + 1, 12, -3.08), p(i, 12, -3.08));
  }
  f.box(limestone, 0, 21.96, 5.42, 10.7, 1.48, .63);
  for (const h of [21.1, 22.8]) f.box(trim, 0, h, 5.7, 11.4, .29, .86);
  const relief = hex(0x5c493a);
  for (const k of sides) {
    f.bar(relief, k * 1.69, 25.16, 5.72, k * 2.24, 24.12, 5.87, .48);
    f.bar(relief, k * 2.24, 24.12, 5.87, k * 1.97, 22.92, 5.92, .34);
    f.bar(relief, k * 1.42, 25.1, 6.03, k * 1.16, 23.88, 6.08, .32);
  }
  f.bar(relief, -2.09, 25.28, 5.46, 2.23, 25.47, 5.46, 1.63);
  f.bar(relief, -1.93, 25.73, 5.61, -3.25, 23.39, 5.69, .52);
  f.bar(relief, 1.83, 25.21, 5.83, 2.57, 27.16, 5.83, 1);
  f.bar(relief, 2.31, 27.18, 5.88, 3.71, 26.6, 5.88, .72);
  statue(site, f, 0, 25.9, 5.95, 3.27, shade);
  f.bar(shade, 0, 28.17, 6.14, -1.84, 27.17, 6.41, .4);
  f.bar(shade, 0, 26.52, 6.45, .91, 24.69, 6.74, .53);
  for (const k of sides) {
    for (const u of [4.98, 10.3]) m.turn(limestone, f.at(k * u, 0, 5.75), [[.87, 0], [.61, 1.61], [.59, 20.32], [.92, 20.86]], 8);
    row(8, 69, u => m.turn(clipped, f.at(k * 24.56, 0, 49 + u), [[1.66, 0], [1.59, 1.32], [0, 4.87]], 8));
  }
}

function pavilion(site: Site, y: number, x: number, z: number) {
  const f = frame(site, x, y, z, 4.25);
  f.box(limestone, 0, 3.67, .08, 6.64, 7.42, .64);
  f.box(recess, 0, 2.89, .42, 1.87, 2.43, .12);
  for (const k of sides) f.box(trim, k * 1.06, 2.89, .46, .22, 2.83, .61);
  row(7, 1.78, u => f.box(iron, u, 2.91, .64, .067, 2.51, .09));
  f.box(iron, 0, 5.76, .46, .72, .48, .13);
  for (const h of [1.47, 4.25, 6.87, 7.33]) f.box(trim, 0, h, .38, h < 5 ? 2.56 : 7.09, .24, .88);
  f.roof(shade, 0, 7.43, -3.19, 7.06, 7.11, 1.36, .31, .32);
  f.bar(ochre, -1.34, 8.89, -3.13, 1.12, 9.37, -3.13, .64);
}

// Rue Fabert, the independent fence between 2 and 4. W105749250 and
// W198132732 show the double leaves, ivy, stone piers and two low gates.
// Use the four entrances on OSM way 376824059. Dimensions are estimates.
function fabertCourt(site: Site) {
  const { box, at } = frame(site, -75, 0, -378, -85.89);
  const { detail, m } = site;
  // The pedestrian wicket, central double gate and the two beige
  // vehicle gates to the north have different sill and crown levels.
  box(limestone, 1.49, .64, 0, 2.98, 1.35, .36, 'uflr');
  box(limestone, 7.94, .64, 0, 2.65, 1.35, .36, 'uflr');
  box(trim, 1.49, 1.32, 0, 2.98, .13, .46, 'uflr');
  box(trim, 7.94, 1.32, 0, 2.65, .13, .46, 'uflr');
  box(clipped, 10.23, 1.72, -1.11, 9.84, 1.69, 1.34, 'uflr');
  for (const u of [2.72, 6.48]) {
    box(limestone, u, 1.94, 0, .54, 4.01, .59, 'flr');
    box(shade, u, .47, 0, .64, 1.04, .69, 'uflr');
    box(trim, u, 3.71, 0, .79, .19, .85, 'uflrd');
    box(shade, u, 4.03, 0, .68, .21, .72, 'uflr');
  }
  for (const [u, width, height, paint] of [
    [1.27, 2.41, 2.89, iron], [4.6, 3.22, 3.45, iron],
    [10.84, 3.13, 1.38, shade], [13.86, 2.91, 1.38, shade],
  ] as const) {
    const bottom = u < 2 ? 1.32 : .1;
    box(paint, u, height, 0, width, .12, .14, 'uflr');
    box(paint, u, bottom, 0, width, .12, .14, 'uflr');
    row(detail < 2 ? 6 : 14, width, x =>
      box(paint, u + x, (height + bottom) / 2, 0, .06, height - bottom, .09, detail < 2 ? 'f' : 'flr'));
  }
  if (detail < 2) return;
  for (const u of [3.02, 4.6, 6.18]) box(iron, u, 1.74, .02, .095, 3.34, .14, 'flr');
  for (const h of [.98, 1.21, 3.19]) box(iron, 4.6, h, .08, 3.24, .065, .085, 'fud');
  // Small open oval tracery on both leaves, seen almost in profile.
  for (const u of [3.81, 5.39]) for (const h of [.57, 2.78]) {
    const point = (a: number, r: number) => at(u + .55 * Math.cos(a) * r, h + .37 * Math.sin(a) * r, .103);
    for (let j = 0; j < 10; j++) {
      const a = j * Math.PI / 5, b = (j + 1) * Math.PI / 5;
      m.face(iron, [.997, 0, .072], point(a, 1), point(b, 1), point(b, .86), point(a, .86));
    }
  }
  row(7, 1.9, (u, i) => {
    const h = 1.34 + .36 * Math.cos(3.6 * i);
    box(i % 2 ? clipped : hex(0x577640), 7.67 + u, 1.36 + h / 2, .07, .48, h, .54, 'uflr');
  });
}

// Nos. 4 and 18, W105749250 / W131052376. The register excludes
// these from the repeated floor grid. Model the broken shop line and
// different floor heights separately. The postwar neighbour stays plain.
function fabert(site: Site, y: number) {
  for (const [x, z, n, w, retail] of [[-75.55, -370.1, 5, 15.84, 0], [-83.15, -268.4, 11, 34.9, 1]]) {
    const f = frame(site, x, y, z, -85.7);
    const levels = retail ? [0, 4.1, 7.7, 11.55, 15.11, 18.3, 21.2, 25] : [0, 4.8, 9.6, 13, 16.3, 19.55, 22.7];
    f.box(limestone, 0, 12.1, .14, w, 24.2, .42);
    for (let j = 1; j < levels.length; j++) {
      const h = levels[j], low = levels[j - 1], tall = h - low;
      f.box(trim, 0, h - .2, .54, w, .22, .63, 'fud');
      if (site.detail < 2 && j > 4) continue;
      row(n, w, (u, i) => {
        if (j === 1 && retail) {
          f.box(iron, u, 1.85, .52, 2.84, 3.65, .29);
          f.box(hex(0x2c3434), u, .42, 2.07, 3.09, .91, .52);
          f.box(clipped, u, .97, 2.07, 2.98, .37, .56);
          f.box(trim, u, 2.93, 2.37, 3.18, .26, .096);
          for (const k of sides) site.m.face(k > 0 ? trim : limestone, [0, k, 0], f.at(u - 1.59, 3.73, .4), f.at(u + 1.59, 3.73, .4),
            f.at(u + 1.59, 3.03, 2.38), f.at(u - 1.59, 3.03, 2.38));
          f.bar(iron, u + 1.47, 0, 2.17, u + 1.47, 3.01, 2.17, .073);
          return;
        }
        const length = j === 1 && i === 1 ? 3.89 : tall * .65;
        const h0 = low + tall * .82 - length;
        f.box(recess, u, h0 + length / 2, .39, 1.36, length, .064, 'f');
        if (site.detail < 2) return;
        for (const k of sides) f.box(trim, u + k * .77, h0 + length / 2, .47, .2, length + .17, .26, 'lrf');
        f.box(ochre, u, h0 + length / 2, .46, .07, length, .07, 'f');
        f.box(shade, u, h0 + length + .11, .63, 1.91, .23, .62, 'fud');
        if (j > 1) {
          f.box(iron, u, h0 + .61, .82, 1.64, .075, .084, 'fud');
          row(7, 1.62, p => f.box(iron, u + p, h0 + .27, .8, .041, .67, .057, 'f'));
        }
      });
    }
    f.box(trim, 0, 24.45, .46, w + .31, .55, 1.43);
  }
}

// Partial photographic records can describe a doorway without supplying
// a repeated floor plan. Keep these separately placed on the flat boulevard.
const doors = [
  [-215.793, 314.393, -85.7, 'brick'], // W81661178
  [-197.815, 78.078, -86.8, 'deep'], // W122284740
  [-169.036, 29.259, 93.1, 'oak'], // W102986446
  [-98, -70.95, -84.7, 'lamp'], // W130111039
] as const;

function doorway(site: Site, [x, z, angle, type]: typeof doors[number]) {
  if (site.detail === 0) return;
  const f = frame(site, x, 0, z, angle);
  const brick = type === 'brick', oak = type === 'oak', lamp = type === 'lamp';
  const r = brick ? .57 : lamp ? .79 : 1.26;
  const h = brick ? 2.7 : lamp ? 2.92 : oak ? 4.38 : 3.76;
  const d = type === 'deep' ? .85 : .44;
  const joinery = oak ? hex(0x935638) : lamp ? hex(0x475d60) : brick ? hex(0x55382c) : recess;
  f.box(joinery, 0, h / 2, .083, 2 * r, h, .14);
  for (const k of sides) f.box(limestone, k * (r + .17), h / 2, d / 2, .36, h, d);
  f.box(trim, 0, h + .41, d / 2, 2 * r + .89, .88, d);
  f.box(trim, 0, h + .88, d * .63, 2 * r + 1.16, .18, d * 1.31, 'fud');
  if (brick) for (const k of sides) {
    const u = 1.73 * k;
    f.box(hex(0xa24b2e), u, 2.25, .11, 1.72, 2.55, .17);
    f.box(trim, u, 2.22, .23, 1.16, 1.55, .3);
    f.box(iron, u, 2.22, .39, .79, 1.19, .045, 'f');
    row(4, .72, p => f.box(ochre, u + p, 2.22, .44, .025, 1.17, .08, 'f'));
    f.bar(trim, k * .92, h + .11, .53, 0, h + .85, .53, .124);
  }
  if (site.detail < 2) return;
  // Only these first-floor openings are visible in the two close-ups.
  if (brick || type === 'deep') {
    const base = h + 1.04;
    for (const u of brick ? [-1.73, 1.73] : [0]) {
      const w = brick ? 1.29 : 2.42;
      f.box(lead, u, base + 1.14, .11, w, 2.32, .15, 'lrf');
      for (const k of sides) {
        f.box(trim, u + k * (w / 2 + .06), base + 1.14, .18, .14, 2.34, .32, 'lrf');
        if (brick) f.box(trim, u + k * .32, base + 1.16, .24, .59, 2.28, .08, 'lrf');
      }
      if (!brick) f.box(trim, u, base + 1.16, .21, .096, 2.28, .16);
      f.box(trim, u, base + 2.36, .23, w + .44, .13, .51);
      f.box(brick ? iron : trim, u, base + .68, .48, w + .24, .083, .16);
      row(8, w, p => f.box(brick ? iron : limestone, u + p, base + .31, .48, brick ? .038 : .1, .67, .08, 'lrf'));
    }
    f.box(trim, 0, h + .93, d / 2, brick ? 5.61 : 5.1, .16, d + .37);
  }
  if (oak || brick) {
    const rise = oak ? .95 : .21;
    const arc = (j: number) => f.at(r * Math.cos(j * Math.PI / 12), h - rise + rise * Math.sin(j * Math.PI / 12), d + .04);
    for (let i = 0; i < 12; i++) {
      site.m.face(joinery, f.out, f.at(0, h - rise, .16), arc(i), arc(i + 1));
      site.m.bar(trim, arc(i), arc(i + 1), .093);
    }
  }
  if (oak) {
    f.box(hex(0x8297a8), 0, 3.64, .21, 1.23, .86, .15, 'f');
    row(9, 1.23, u => f.box(iron, u, 3.64, .31, .021, .86, .051, 'f'));
    f.box(ochre, 0, 1.59, .21, .083, 3.16, .19);
    for (const k of sides) {
      const u = k * .62;
      for (const v of [.19, 1.38, 2.95]) f.box(ochre, u, v, .21, 1.01, .08, .16);
      for (let i = 0; i < 16; i++) {
        const p = (j: number) => f.at(u + .33 * Math.cos(j * Math.PI / 8), 2.17 + .64 * Math.sin(j * Math.PI / 8), .19);
        site.m.face(iron, f.out, f.at(u, 2.17, .19), p(i), p(i + 1));
        site.m.bar(ochre, p(i), p(i + 1), .047);
      }
    }
  }
  if (lamp) {
    f.box(lead, 0, 5.14, .11, 1.64, 2.46, .18, 'lrf');
    f.box(trim, 0, 5.14, .23, .072, 2.46, .08);
    for (const k of sides) f.box(trim, k * .89, 5.14, .18, .18, 2.49, .34);
    for (const v of [4.04, 4.88]) f.box(iron, 0, v, .36, 1.84, .065, .093);
    f.box(trim, 0, 6.44, .23, 2.13, .17, .58);
    f.box(iron, 0, 2.48, .17, 1.23, .45, .1);
    f.bar(iron, 1.12, 3.64, .18, 1.12, 3.64, 1.11, .064);
    site.m.turn(trim, f.at(1.12, 3.12, 1.04), [[.11, 0], [.23, .36]], 4);
    site.m.turn(iron, f.at(1.12, 3.48, 1.04), [[.28, 0], [.03, .16]], 4);
    for (const k of sides) f.bar(iron, k * .87, 4.11, .37, -k * .87, 4.84, .37, .037);
  }
  row(11, 2 * r + .63, u => f.box(ochre, u, h + .72, d, .085, .126, .12, 'lrfd'));
  for (const k of sides) {
    const u = k * (r + .19);
    f.box(trim, u, .24, d / 2, .47, .48, d + .28);
    f.box(ochre, u, h + .33, d, .31, .69, .29);
    if (type === 'deep') row(10, h, p => f.box(shade, u * 1.52, h / 2 + p, .19, 1.02, .043, .38));
  }
}

// VM. Varenne has a white globe, three lamps under the lintel and
// a square railing on a low stone base. The other two accesses use
// the surveyed plan direction and an estimated version of that railing.
function entrance(site: Site, x: number, y: number, z: number) {
  const { m, detail } = site;
  const f = frame(site, x, y, z, x < -160 || x > 0 ? 94 : 93);
  const metal = hex(0x163330), ivory = hex(0xfff0b9);
  const tall = x > 0;
  f.box(metal, -.01, 1.06, -.59, 2.59, .071, .16, 'urfd');
  for (const k of sides) {
    f.box(limestone, k * 1.21, .11, -.82, .23, .39, 4.52);
    f.box(metal, k * 1.21, .91, -1.69, .064, .091, 2.24);
    f.box(metal, k * 1.21, .55, -2.81, .096, 1.04, .096);
  }
  if (tall) {
    const p = f.at(-1.29, 0, -2.81);
    m.turn(metal, p, [[.18, 0], [.12, .57], [.069, .86], [.056, 3.42], [.13, 3.59]], 6);
    m.turn(ivory, p, [[.12, 3.57], [.24, 3.72], [.19, 3.94], [0, 4]], 8);
    f.box(metal, -1.29, 3.02, -2.81, 1.37, .56, .19);
    f.box(hex(0x872331), -1.29, 3.02, -2.81, 1.27, .46, .211);
  }
  if (detail < 2) return;
  for (const k of sides) {
    row(22, 4.21, u => f.box(metal, k * 1.21, .59, u - .86, .038, .73, .042, 'lrfb'));
    f.box(metal, k * 1.21, .83, -.75, .054, .049, 4.29);
    f.box(trim, k * 1.21, .33, -.82, .253, .085, 4.52, 'lrfu');
  }
  f.box(iron, 0, .072, -1.71, 2.19, .19, 2.25, 'uf');
  f.box(shade, 0, .26, -.69, 2.19, .29, .19);
  for (const u of [-.7, 0, .7]) f.box(ivory, u, .27, -.571, .19, .17, .07);
  if (detail === 3) for (let j = 0; j < 4; j++)
    f.box(dim(shade, .45 + j * .12), 0, .17 + j * .024, .59 + j * .2, 2.16, .048, .19, 'uf');
}

// Across the river from V845 and V846. Cours la Reine lies beyond
// the original circuit extract. OSM 822470553, 557–559 and 565 give
// the Grand Palais drums, the two vaulted roofs and the glass crossing.
function coursLaReine(site: Site, placeProp: typeof prop) {
  const { m, detail } = site;
  const avenue = frame(site, -157.5, 0, -638.9, -91.95);
  avenue.box(hex(0x666268), 49, -.06, -3.7, 99, .23, 22, 'u');
  const quay = frame(site, -157.5, 0, -640, -2.58);
  for (const side of sides) {
    quay.box(shade, side * 66, -.78, 0, 113, 3.5, 2.2, 'flru');
    if (detail) quay.box(trim, side * 66, 1, 0, 113.2, .23, 2.35, 'flru');
  }

  // Plain envelopes on the west side of the avenue, behind the trees.
  for (const [x, z, w, d, h] of [[-252, -745, 19, 53, 27], [-223, -726, 39, 12, 22],
    [-188, -754, 16, 23, 24], [-204, -773, 44, 15, 21]])
    m.box(limestone, [x, h / 2, z], [w, h, d], .035, 'fru');

  const hall = frame(site, 2.35, 0, -853.3, 4.42);
  hall.box(limestone, 0, 10, 6, 80, 20, 213, 'flu');
  hall.box(shade, -66, 10, 0, 56, 20, 102, 'flu');
  hall.box(trim, 0, 22.5, 0, 57, 5, 205, 'flu');
  hall.box(limestone, -50, 22.5, 0, 43, 5, 59, 'flu');
  const glass = hex(0x789d99), ribs = hex(0x375963);
  m.use('satin');
  const steps = detail ? 8 : 4;
  for (const cross of [false, true]) {
    const point = (i: number, back: boolean) => {
      const a = i * Math.PI / steps, u = Math.cos(a) * 22, h = 25 + 17 * Math.sin(a);
      return cross ? hall.at(back ? 40 : -49, h, u) : hall.at(u, h, back ? -94 : 94);
    };
    const centre = cross ? hall.at(-49, 25) : hall.at(0, 25, 94);
    for (let i = 0; i < steps; i++) {
      m.face(dim(glass, i % 2 ? .91 : 1), [0, 1, 0], point(i, false), point(i + 1, false),
        point(i + 1, true), point(i, true));
      m.face(i % 2 ? glass : ribs, cross ? [-1, 0, 0] : hall.out, centre, point(i, false), point(i + 1, false));
    }
  }
  m.turn((i, j) => i === 2 || j % 2 ? ribs : glass, hall.at(0, 25),
    [[36.6, 0], [31.7, 12.5], [18.3, 21.65], [0, 25]], detail ? 12 : 8);
  if (detail < 2) return;
  m.turn(ribs, hall.at(0, 50), [[1.64, 0], [.55, 3.6], [0, 7]], 4);
  // A second line parallel to the quay, then the return up Roosevelt.
  const far: Site = { ...site, detail: 0 };
  for (const [x, z] of [[-128.4, -668.7], [-120.3, -669.3], [-117, -669.4], [-109.3, -669.9],
    [-101.2, -669.8], [-94.1, -670.1], [-86.9, -670.4], [-79.5, -670.7], [-72.2, -670.9],
    [-149.7, -734.7], [-150.1, -745.4], [-150.5, -756], [-150.9, -766.7], [-151.3, -777.3]])
    placeProp(far, { kind: 0, at: [x, z], height: 15 + Math.sin(x), angle: 0 }, 0, true, 1.38);
}

// V845, V846. The bridge passes straight ahead when the race turns
// right. OSM way 183618971, southern abutment to the Cours la Reine.
function pontDesInvalides(site: Site, placeProp: typeof prop) {
  coursLaReine(site, placeProp);
  const { m, detail } = site, f = frame(site, -153.04, 0, -490, -91.71);
  f.box(hex(0x57565a), 74.4, -.16, 0, 149, .46, 18.75, 'ulrfb');
  for (const side of sides) {
    f.box(shade, 74.4, .14, side * 7.68, 149, .13, 3.36);
    f.box(limestone, 74.4, .63, side * 9.23, 149, 1.04, .34, 'lrfb');
    f.box(trim, 74.4, 1.21, side * 9.23, 149, .16, .43, 'ulrfb');
  }
  if (!detail) return;
  for (let i = 0; i < 16; i++) f.box(limestone, 4 + 9 * i, .081, 0, 2.84, .012, .17, 'u');
  // Measured positions. Keep a simple silhouette across the water.
  const lamps = [
    [-167, -468.9], [-135.7, -470.2], [-162.3, -499.7], [-143.8, -500.3],
    [-163.1, -518.6], [-144.5, -519.2], [-163.6, -536.3], [-145.2, -537],
    [-164.3, -555.3], [-145.8, -555.8], [-164.9, -573], [-146.4, -574],
    [-165.3, -591.8], [-146.9, -592.3], [-166, -609.5], [-147.4, -610], [-165.6, -627.3], [-147.9, -628.5],
  ];
  m.use('satin');
  for (const [x, z] of lamps) {
    if (detail === 1 && z < -550) continue;
    m.box(iron, [x, 3, z], [.17, 6.1, .17], 0, 'flr');
    m.turn(j => j === 1 ? trim : iron, [x, 6, z], [[.12, 0], [.17, .19], [.3, .64], [0, .93]], 5);
    if (z > -491) {
      m.box(iron, [x, 5.66, z], [1.84, .089, .1], 0);
      for (const k of sides) m.box(iron, [x + .84 * k, 5.51, z], [.32, .24, .3], 0);
    }
  }
  const far: Site = { ...site, detail: 0 };
  for (const x of [-231,-226,-220.9,-216.2,-211.3,-206.7,-202.1,-196.8,-123.6,-118.1,-110.5,-102.7,-95.5,-88])
    placeProp(far, { kind: 0, at: [x, -651.5 - .045 * (x + 124)], height: 12 + 2 * Math.sin(x), angle: 0 }, 0, true, 1.25);
}

// Place Vauban from Tourville. V2313 shows the east plinth in profile.
// Only the masses of the stone base and standing bronze read at speed.
function vauban(site: Site) {
  const { m } = site;
  const grass = hex(0x788646), pavement = hex(0xc2aa85), bronze = hex(0x344541);
  const pad = (x: number, z: number, angle: number, sign: number) => {
    const f = frame(site, x, 0, z, angle);
    f.box(shade, 0, .19, 0, 3.28, .44, 3.4);
    f.box(limestone, 0, .54, 0, 2.82, .29, 3.12);
    f.box(shade, 0, 1.52, 0, 2.33, 1.78, 2.77);
    f.box(limestone, 0, 2.52, 0, 2.62, .35, 2.93);
    f.box(ochre, 0, 3.24, 0, 1.84, 1.25, 2.08);
    f.box(trim, 0, 3.94, 0, 2.11, .2, 2.37);
    statue(site, f, 0, 4, 0, 3.33, bronze);
    if (!site.detail) return;
    for (const k of sides) {
      f.box(limestone, k * .93, 1.67, .91, .5, 1.93, .87);
      f.bar(bronze, k * .48, 6.18, .06, k * .53, 5.35, .24, .18);
      if (sign < 0) statue(site, f, k, .64, .85, 1.91, shade);
    }
  };
  const island = (ring: number[][]) => {
    m.use('felt');
    const at = ([x, z]: number[], y: number): V => [x, y, z];
    for (let i = 1; i < ring.length - 1; i++)
      m.face(grass, [0,1,0], at(ring[0], .04), at(ring[i], .04), at(ring[i + 1], .04));
    ring.forEach((p, i) => m.bar(pavement, at(p, .059), at(ring[(i + 1) % ring.length], .059), .21));
  };
  island([[35.2,535.7],[50.1,536.7],[48.8,542.2],[46.7,547.8],[44.2,552.9],[42.4,555.8]]);
  island([[-48,529.4],[-47,531.6],[-60.9,552.5],[-63.7,546.6],[-65.9,540.1],[-67.6,532.5],[-68,527.6]]);
  pad(42.03, 541.4, -10.1, 1);
  pad(-53.73, 533.94, 23.8, -1);
}

// Far end of Tourville, where the street beyond the square is not yet
// in the district cache. Only visible on the approach from the east.
function tourville(site: Site, placeProp: typeof prop) {
  const far: Site = { ...site, detail: 0 };
  for (const [x, z] of [[-49.5,510.3],[-54.4,510],[-60.4,509.5],[-66.4,509],[-78.5,508.2],[-84.8,507.5],
    [-96.9,523.6],[-102.5,523.1],[-108.7,522.5],[-115.4,522],[-121.7,521.6],[-127.5,521.1],[-132.5,520.8],[-138,520.4]])
    placeProp(far, { kind: 0, at: [x, z], height: 12 + 2.11 * Math.sin(z), angle: 0 }, 0, true, 1.39);
}

// V2661 and V2680. Beyond the turn into La Tour-Maubourg the
// carriageway runs between two planted strips and parking lanes.
// The avenue itself belongs to the junction drawing for way 572518389.
function tourvilleOuest(site: Site, placeProp: typeof prop) {
  const { m, detail } = site;
  const lane = (x: number, z: number, a: number, b: number, kerbs = true) => {
    const f = frame(site, (x + a) / 2, 0, (z + b) / 2, Math.atan2(b - z, a - x) * 180 / Math.PI);
    const length = Math.hypot(a - x, b - z);
    m.use('felt');
    f.box(hex(0x626264), 0, -.08, 0, length + .3, .154, kerbs ? 5.2 : 4, 'u');
    if (kerbs) for (const k of sides)
      f.box(hex(0xa7a197), 0, .016, 2.64 * k, length, .088, .32, 'ufb');
  };
  lane(-226.8, 491.6, -296.3, 487.1);
  lane(-296.3, 487.1, -434.2, 474.6);
  lane(-434.2, 474.6, -455.2, 487.7, false);
  lane(-235.4, 504.1, -242.1, 515, false);
  lane(-242.1, 515, -402.9, 503.6);
  lane(-402.9, 503.6, -409.2, 490.6, false);

  // The district already has the first five trees on either side.
  // Use alternating stems in the distance and thin both rows on low.
  const far: Site = { ...site, detail: 0 };
  const line = (points: number[][]) => {
    points.forEach(([x, z], i) => {
      if ((detail < 2 || x < -300) && i % (detail ? 2 : 3)) return;
      placeProp(far, { kind: 0, at: [x, z], height: 12.4 + 1.5 * Math.sin(x), angle: 0 }, 0, true, 1.24);
    });
  };
  line([[-261.2,510.4],[-267,510.4],[-272.5,509.9],[-279.1,509.1],[-284.2,508.8],[-289.9,508.3],
    [-296,508],[-301.6,507.7],[-307.5,507.2],[-313.3,506.7],[-319.3,506.1],[-324.9,505.8],
    [-330.4,505.2],[-336.4,504.7],[-343,504.2],[-348.8,503.9],[-355,503.4],[-361,502.8],
    [-367,502.4],[-372.8,502],[-379.1,501.3],[-384.9,500.9],[-391.2,500.3],[-397.3,499.9]]);
  line([[-260.6,493.9],[-266.7,493.4],[-273.3,493.1],[-278.8,492.6],[-301.5,490.8],[-307.9,489.9],
    [-313.6,489.8],[-319.9,489.4],[-325.6,489],[-331.1,488.3],[-336.7,488.1],[-342.5,487.8],
    [-348,487.1],[-354.1,486.6],[-359.8,486.2],[-365.5,485.6],[-371.7,485.1],[-376.9,484.8],
    [-391.6,483.6],[-400.3,483.1],[-405.9,482.5],[-411.3,482],[-417,481.7],[-422.7,481.4],
    [-428.2,481.1]]);
}

export default (base: Sites,
  { roadway, pavement, placement, treeBed, shops, returns, prop }: Tools,
  { dominique, grenelle }: typeof import('./grenelle'),
): FittedSites => ({
  ...base,
  districtReach: 198,
  hazeDensity: .00097,
  keepDistantBands: true,
  shopfronts: fronts,
  envelope: grenelle,
  canopy([x, z]) {
    // V20, V1770 and V2590. Wide crowns on the long double rows.
    if (z > 485 || x > 146 && z > 80) return 1.53;
    // The slender crowns of V553 leave a gap above the corner awning.
    if (x < -174 && x > -184 && z > -187 && z < -122) return [.96, 14.5];
    if (x < -130 && z > -388 && z < 398) return 1.34;
    if (z < -92 && x > -113 && x < -37) return 1.19;
    return 1;
  },
  paving: s => s > 2510 && s < 2730 ? 'square' : 'plain',
  surface: roadway('invalides', [
    171.8, 240.7, 281.9, 341.3, 362.1, 551.2, 569.8, 682.3, 700.5, 830.7, 871,
    962, 999.6, 1127.5, 1142.1, 1259, 1272.5, 1418.9, 1509.2, 1620, 1706.5, 1751.7,
    1927.7, 2098.6, 2115.5, 2234.5, 2310.6, 2364.6, 2495.6, 2559.2, 2671.9, 2707.2, 2789.3,
  ]),
  furniture(site, kind, at, y) {
    treeBed(site, kind, at, y);
    if (kind === 10) entrance(site, at[0], y, at[1]);
    if (kind === 0 && y === 0 && site.detail >= 2) {
      // V2060. Project two sprays from each mapped plane tree on the
      // level boulevard. Use the daylight direction and existing cutout.
      const { m } = site, [x, z] = at;
      const side = Math.floor(Math.abs(x + z)) % 4;
      const r = 2.91 + .63 * Math.sin(3.84 * x);
      m.use('felt');
      for (let i = 0; i < 2; i++) {
        const h = 5.42 + 2.84 * i, a = x + 1.125 * h, b = z - .75 * h;
        const pt = (u: number, v: number): V => [a + r * u, .007 + i * .002, b + r * v];
        m.face(hex(0x91939b), [0,1,0], pt(-1,-1), pt(1,-1), pt(1,1), pt(-1,1));
        foliage(m, side + i);
      }
    }
  },
  banks(add, road) {
    base.banks?.(add, road);
    add([-74.45, -385.65], placement('furniture', fabertCourt));
    add([-184.4, -164.5], placement('furniture', dominique));
    // V1404. The mapped signal is on the axis. Offset the housing to
    // the right-hand walk, clear of the playable carriageway.
    add([-97.4, -11.1], placement('furniture', site => {
      const f = frame(site, -97.4, 0, -11.1, -176);
      f.box(iron, 0, 1.79, 0, .124, 3.74, .123);
      f.box(iron, 0, 3.26, .08, .34, 1.012, .32);
      if (site.detail < 2) return;
      f.box(iron, 0, .41, 0, .235, .88, .226, 'flru');
      for (const h of [2.95, 3.26, 3.57]) {
        f.box(h === 3.57 ? hex(0xc84329) : hex(0x10171b), 0, h, .26, .209, .197, .069, 'f');
        f.box(iron, 0, h + .126, .32, .283, .048, .214, 'ufd');
      }
    }));
    add([-152.2, -465.2], placement('furniture', site => pontDesInvalides(site, prop)));
    add([-217.05, 505.48], placement('kerb', site => tourvilleOuest(site, prop)));
    shops([add, road], fronts);
    pavement([add, road], [
      // Tour-Maubourg. Cross-braced rails at the two café corners.
      ['cross', -1, 308, 324, 1.83, .69], ['bin', 1, 123, 123, 1, 1.18],
      ['cross', -1, 327, 341, 1.82, .69],
      ['cross', 1, 332, 343, 1.82, .91], ['cross', -1, 426, 437, 1.81, .69],
      ['fence', -1, 710, 721, 2.12, 2.73], ['bin', -1, 721, 721, 1, 1.08],
      ['bin', -1, 845, 845, 1, .82], ['bin', -1, 1280, 1280, 1, 4.54],
      // The north terrace, ditch and low wall meet the east walk.
      ['parapet', 1, 1501, 1551, 2.7, 6.34], ['parapet', 1, 1577, 1632, 2.7, 5.71],
      // V1770, V2060. The verge separates the through road from parking.
      ['timber', 1, 1763, 1841, 2.34, 1.32],
      ['rack', 1, 2299, 2307, 1.42, 1.64],
      ['bin', -1, 1865, 1865, 1, 6.2], ['bin', -1, 2683, 2683, 1, 1.27],
    ], [
      [540, 581, -1, 1.42, 0x787572, .16],
      [1003, 1395, -1, 4.5, 0x667843, 6.7],
      [1761, 1922, 1, 3.66, 0x938862, .84], [1936, 2093, 1, 3.66, 0x92815f, .84],
      [1761, 1922, 1, 5.45, 0x626164, 4.57], [1936, 2093, 1, 5.45, 0x626164, 4.57],
      [2120, 2229, 1, 3.66, 0x778950, 1.39],
      [2492, 2655, -1, 3.05, 0x849555, 1.54], [2494, 2661, 1, 3.11, 0x839157, 1.72],
    ]);
    returns([add, road], [
      [[-226.2, 431.9], [-225.1, 416.8], [0, 4.5, 8.27, 11.86, 15.6, 19.2, 22.44, 25.6], 5, 0, [], 2, [], 0], // PT6
      [[-217, 329.2], [-216.1, 318.2], [0, 4.22, 7.92, 11.49, 14.95, 18], 4, 2, [2, 1, 1], 1, [], 0], // PT5
      [[-214.8, 300.9], [-212.8, 275.3], [0, 4.39, 7.95, 10.94, 13.74, 16.58, 19.2], 8, 0, [], 2, [[1, 0, 0], [1, 7, 7], [2, 0, 7]], 0], // PT5
      [[-154.4, 37.5], [-143.1, 36.6], [0, 3.9, 7.33, 10.61, 13.91, 16.87], 5, 0, [], -1, [[1, 0, 0], [1, 2, 2], [1, 4, 4]], 0, true], // W127503522
      [[-193.2, -0.8], [-191.8, -23.6], [0, 4.12, 7.98, 11.41, 14.75, 18], 7, 32, [1, 2, 2, 2], 0, [], 0], // PT3
      [[-156, -188.5], [-157.3, -167.3], [0, 4.73, 8.74, 12.61, 16.11, 19.46, 22.4], 7, 32, [2, 2, 1, 2], 2, [], 0], // PT2
      [[-97.3, -79.4], [-96.7, -87.8], [0, 4.09, 7.94, 11.68, 14.94, 18], 3, 0, [], 1, [[1, 0, 0], [1, 2, 2]], 0], // PF3
      [[-118, -80.3], [-97.3, -79.4], [0, 4.09, 7.94, 11.68, 14.94, 18], 7, 0, [], 3, [[1, 2, 4]], 0], // PF3
      [[207.3, 52.9], [227.6, 57.8], [0, 4.38, 8.23, 11.94, 15.52, 19.15, 22.65, 25.6], 7, 0, [], 2, [[2, 0, 6], [5, 0, 6]], 0], // PE2
      [[209.7, 29.4], [207.3, 52.9], [0, 4.38, 8.23, 11.94, 15.52, 19.15, 22.65, 25.6], 8, 0, [], 3, [], 0], // PE2
      [[219.3, 69.3], [218, 86], [0, 4.3, 7.9, 11.15, 14], 5, 0, [], 1, [], 0], // PE2
      [[217.3, 95.1], [216.1, 109.8], [0, 4.3, 7.9, 11.15, 14], 5, 0, [], -1, [], 0], // PE2
      [[214.2, 114.7], [213.6, 122.7], [0, 4.3, 7.9, 11.15, 14], 3, 0, [], -1, [], 0], // PE2
      [[-142.4, 528.5], [-148.7, 528], [0, 4.7, 8.63, 12.57, 16.08, 19.59, 22.82, 26], 2, 0, [], -1, [], 0], // W77719034
      [[-140.5, 545.7], [-142.4, 528.5], [0, 4.7, 8.63, 12.57, 16.08, 19.59, 22.82, 26], 6, 0, [], 2, [], 0], // W77719034
    ]);
    for (const door of doors) add([door[0], door[1]], site => doorway(site, door));
  },
  sites: [...base.sites.map((mark, i): Sites['sites'][number] => ({
    ...mark,
    draw(site, y, parts, rings, fronts) {
      // Replace only the roof. Keep the original drums under both
      // levels, without drawing a second surface behind the ribs.
      if (i === 0) mark.draw({ ...site, detail: 1 }, y, parts, rings, fronts,
        (_, h, x, z) => cover(site, h, x, z));
      else mark.draw(site, y, parts, rings, fronts);
      if (site.detail < 2) return;
      if (i === 0) {
        const [, x, z, , , , , a] = parts[0];
        drums(site, y, x, z);
        portico(site, y, x, z, a);
        pavilion(site, y, 26.13, 507.23);
        pavilion(site, y, -38.29, 502.38);
      } else if (i === 1) portal(site, y);
    },
  })), { at: [-80, -319], reach: 215, detailedTo: 128, draw: fabert },
  { at: [1, 537], reach: 220, detailedTo: 0, draw: vauban },
  { at: [-90, 523], spans: [[2200, 2370]], detailedTo: 0, draw: site => tourville(site, prop) },
  { at: [-157.8, 70.04], reach: 108, detailedTo: 65, draw: basin }],
});

// W81661175, AL-2. The stone bowl is pierced above the spouts.
// OSM n262275726 locates the centre. The radii and levels are estimates.
function basin(site: Site, y: number) {
  const { m, detail } = site;
  const origin: V = [-157.8, y, 70.04];
  const close = detail > 1, n = close ? 32 : 12;
  m.base = origin;
  m.use('matte');
  m.turn(hex(0x576438), origin, [[8.7, -.24], [8.7, .1], [5.62, .1]], n);
  m.turn(limestone, origin, [[5.69, .09], [5.55, .34], [5.19, .34], [5.09, .13]], n);
  m.turn(hex(0x3b5939), origin, [[5.13, .18], [0, .18]], n);
  m.turn(r => r === 1 || r === 3 ? shade : limestone, origin,
    [[.92, .15], [.74, .36], [.4, 1.34], [1.46, 1.4], [1.51, 1.52], [1.51, 1.65], [.41, 1.67],
      [.39, 1.99], [.23, 2.36], [.32, 2.47], [.19, 2.57], [.21, 3.14], [.27, 3.25], [0, 3.25]], close ? 16 : 8);
  if (!close) return;
  for (let k = 0; k < 4; k++) {
    const f = frame(site, origin[0], y, origin[2], k * 90 + 22);
    f.box(shade, 0, .33, .81, .49, .31, .63);
    m.turn(limestone, f.at(0, 0, .83), [[.21, .47], [.16, .93], [.24, 1.29], [.15, 1.43]], 6);
    for (const side of sides) {
      f.bar(trim, side * .11, .46, 1.05, side * .12, 1, .98, .098);
      f.bar(limestone, side * .08, .72, .85, side * .23, 1.29, .62, .16);
      f.box(trim, side * .12, .5, 1.07, .12, .1, .19);
    }
    m.turn(trim, f.at(0, 0, .21), [[.05, 2.62], [.17, 2.87], [.13, 3.04], [.041, 3.11]], 6);
  }
  for (let i = 0; i < 24; i++) {
    const f = frame(site, origin[0], y, origin[2], i * 15);
    for (const s of sides) f.bar(trim, s * .18, 1.65, 1.45, -s * .14, 1.93, 1.51, .053);
    f.box(limestone, 0, 1.93, 1.51, .32, .06, .12, 'lrfu');
    if (i % 2) continue;
    f.box(trim, 0, 1.53, 1.55, .19, .18, .17);
    f.box(ochre, 0, 1.48, 1.66, .066, .07, .064);
  }
}
