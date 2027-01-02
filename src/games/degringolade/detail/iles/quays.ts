import { dim, hex, type Paint } from '../../../../cities/mason';
import type { Site } from '../../../../cities/street';
import { bronze, frame, gilt, limestone, recess, row, shade, sides, slate, trim } from '../../parts/streets/architecture';
import { figure } from './tracery';
import { garden as plant } from './cathedral';

type Wall = ReturnType<typeof frame>;
const iron = hex(0x253238), enamel = hex(0x163360), glass = hex(0x333640);

// QB, SL-BR and SL-29. The two narrow mapped edges over the dark
// return at No. 1 share a shallow, clipped gable and a short iron bracket.
export function bourbon(site: Site, y: number) {
  if (!site.detail) return;
  const { m } = site, f = frame(site, 449.95, y, 151.15, -153.03);
  const stone = hex(0xeee5d4);
  const base = 13.48;
  f.box(stone, 0, base + .95, .22, 4.97, 1.9, .48, 'lrf');
  m.face(stone, f.out, f.at(-2.49, 15.38, .46), f.at(2.49, 15.38, .46),
    f.at(.97, 16.21, .46), f.at(-.97, 16.21, .46));
  f.box(slate, 0, 16.21, .29, 2.04, .13, .64);
  for (const k of sides) {
    f.bar(slate, k * .96, 16.21, .47, k * 2.53, 15.37, .47, .128);
    for (const h of [4.47, 7.81, 11.12]) {
      f.box(iron, .067 + k * 1.6, h, .415, 1.24, .052, .062, 'fud');
    }
  }
  // QB, houses 1 and 3. The new party walls rise behind the clipped
  // pediment and taper down towards the quay. Keep the caps in tier 1.
  for (const x of [2.93, 8.11]) {
    const cap = x < 3 ? 22.5 : 22.01;
    const at = (u: number, d: number, h: number) => f.at(x + u, h, -d);
    for (const k of sides) {
      const p = .165 * k;
      m.face(stone, [k, 0, 0], at(p, .47, 20.34), at(p, 3.82, 20.34), at(p, 3.82, cap), at(p, 2.46, cap));
    }
    m.face(shade, f.out, at(-.165,.47,20.34), at(.165,.47,20.34), at(.165,2.46,cap), at(-.165,2.46,cap));
    f.box(slate, x, cap, -3.14, .44, .13, 1.47, 'ulrf');
  }
  if (site.detail < 3) return;
  const x = -2.75;
  f.box(iron, x, 4.2, .32, .07, .87, .073);
  f.bar(iron, x, 3.95, .32, x, 4.54, .97, .052);
  f.box(iron, x, 4.54, .78, .058, .068, .97);
  // A single bare scroll, without a sign.
  const curl = (a: number) => f.at(x, 4.34 + .19 * Math.cos(a), 1.23 + .18 * Math.sin(a));
  for (let i = 0; i < 6; i++) m.bar(iron, curl(.8 * i), curl(.8 * (i + 1)), .038);
}

function wheel(site: Site, f: Wall, u: number, h: number, z: number, r: number, paint: Paint, n: number) {
  const p = (a: number, radius: number, depth: number) => f.at(u + Math.cos(a) * radius, h + Math.sin(a) * radius, depth);
  for (let i = 0; i < n; i++) {
    const a = i * 2 * Math.PI / n, b = (i + 1) * 2 * Math.PI / n;
    site.m.face(recess, f.out, f.at(u, h, z), p(a, r, z), p(b, r, z));
    site.m.face(paint, f.out, p(a, r, z), p(b, r, z), p(b, r * 1.17, z + .17), p(a, r * 1.17, z + .17));
  }
}

// CON-H. A blue barrel with a gilded lip above the square clock case.
// The words, coat of arms and numerals are reduced to geometric bosses.
function clock(site: Site, y: number) {
  const f = frame(site, -339.8, y, -267.5, -63.72);
  const { m } = site;
  f.box(enamel, 0, 6, 5.2, 6.35, 7.8, .39);
  for (let i = 0; i < 16; i++) {
    const p = (j: number, d: number) => f.at(3.17 * Math.cos(j * Math.PI / 16), 9.88 + 3.17 * Math.sin(j * Math.PI / 16), d);
    m.face(enamel, f.out, f.at(0, 9.87, 5.39), p(i, 5.39), p(i + 1, 5.39));
    m.face(slate, [0, 1, 0], p(i, 4.55), p(i + 1, 4.55), p(i + 1, 6.17), p(i, 6.17));
    m.bar(gilt, p(i, 6.17), p(i + 1, 6.17), .13);
  }
  for (const k of sides) {
    for (let j = 0; j < 10; j++) f.box(gilt, k * (2.81 - j % 2 * .33), 2.74 + j * .78, 5.46, .09, .16, .11);
    f.box(gilt, k * 2.17, 4.09, 5.7, 1.04, .19, .92);
    figure(site, f.at(k * 2.17, 4.18, 5.74), 2.56, bronze);
    m.turn(gilt, f.at(k * 2.17, 6.54, 5.74), [[.18, 0], [.21, .2], [0, .39]], 6);
    f.box(gilt, k * 1.53, 5.8, 5.72, .15, 3.61, .67);
    f.bar(gilt, k * 1.89, 8.64, 5.96, 0, 9.53, 5.96, .15);
  }
  f.box(hex(0x9a6831), 0, 5.93, 5.67, 3.11, 3.52, .54);
  for (const h of [3.12, 4.17, 7.6, 8.6]) f.box(gilt, 0, h, 5.77, 3.51, .13, .68);
  wheel(site, f, 0, 5.91, 6.01, 1.22, gilt, 32);
  row(24, Math.PI * 2, a => f.bar(gilt, Math.cos(a) * .2, 5.91 + Math.sin(a) * .2, 6.11,
    Math.cos(a) * 1.14, 5.91 + Math.sin(a) * 1.14, 6.11, .045));
  f.bar(gilt, 0, 5.91, 6.21, -.74, 6.33, 6.21, .11);
  f.bar(gilt, 0, 5.91, 6.22, .42, 6.47, 6.22, .12);
  wheel(site, f, 0, 10.12, 5.74, .6, gilt, 10);
  // CON-NE. Two stacks, the open bell chamber and tiled finial.
  for (const k of sides) {
    f.box(limestone, 3.35 * k, 32.13, 0, 1, 5.73, 1.13);
    f.box(trim, 3.35 * k, 35, 0, 1.19, .31, 1.27);
    for (const j of sides) f.box(iron, 1.32 * k, 38.49, 1.32 * j, .21, 3.53, .21);
  }
  for (let i = 0; i < 6; i++) {
    const r = 2.2 - i * .35;
    m.turn(i % 2 ? gilt : iron, f.at(0, 40.18 + i * .76), [[r, 0], [r - .35, .78]], 8);
  }
  f.box(gilt, 0, 45.07, 0, .13, 1.47, .13);
}

export function palace(site: Site, y: number) {
  clock(site, y);
  const f = frame(site, -389.2, y, -293.64, -153.72);
  f.roof(slate, 0, 21.04, -5.09, 104.5, 11.67, 6.88, .98, .09);
  row(25, 103.2, (u, i) => {
    if (Math.abs(u) < 6 || Math.abs(u - 12) < 4 || u > 46) return;
    for (const h of [6.28, 10.96, 16.12]) {
      f.box(limestone, u, h - .03, .54, 2.93, .18, .65, 'fud');
      f.box(trim, u, h + 1.94, .49, .12, 3.8, .17, 'lrf');
      f.box(trim, u, h + 2.79, .51, 2.27, .11, .21, 'fu');
      for (const k of sides) f.box(shade, u + k * 1.17, h + 1.98, .53, .17, 3.9, .32, 'lrf');
    }
    f.box(limestone, u, 23.02, -.75, 2.64, 3.44, 2.32, 'lr');
    for (const k of sides) f.bar(trim, u + k * 1.32, 24.44, .61, u, 26.31, .61, .21);
    if (i % 3 === 0) {
      f.box(limestone, u, 26.63, -3.84, 1.03, 5.51, 1.27);
      f.box(shade, u, 29.4, -3.84, 1.32, .29, 1.58);
    }
  });
  for (const [x, z, h] of [[-436, -311, 34.69], [-399.8, -298.7, 36.19], [-387.9, -292.4, 35.87]]) {
    const g = frame(site, x, y, z, -153.72);
    g.box(iron, 0, h + .42, 0, .14, 2.75, .14);
  }
}

function arcade(site: Site, f: Wall, u: number, bottom: number, d: number, w: number, height: number) {
  const r = w / 2, h = bottom + height - r;
  f.box(glass, u, (h + bottom) / 2, d, w, h - bottom, .06, 'f');
  for (let i = 0; i < 6; i++) {
    const at = (j: number, v: number, z: number) => f.at(u + v * Math.cos(j * Math.PI / 6), h + v * Math.sin(j * Math.PI / 6), z);
    site.m.face(glass, f.out, f.at(u, h, d), at(i, r, d), at(i + 1, r, d));
    site.m.face(shade, f.out, at(i, r, d), at(i + 1, r, d), at(i + 1, r + .11, d + .32), at(i, r + .11, d + .32));
    site.m.face(trim, f.out, at(i, r + .11, d + .32), at(i + 1, r + .11, d + .32),
      at(i + 1, r + .29, d + .32), at(i, r + .29, d + .32));
  }
  for (const k of sides) f.box(trim, u + k * (r + .14), (h + bottom) / 2, d + .16, .29, h - bottom, .42, 'lrf');
  f.box(trim, u, bottom + height / 2, d + .13, .13, height, .09, 'f');
  f.box(trim, u, h, d + .13, w, .16, .15, 'fu');
  f.box(trim, u, bottom, d + .22, w + .89, .26, .68, 'fud');
}

// HV-S and HV-S2. Three arches between two niches on each pavilion.
// The central run has a lower mansard with alternating pediments.
export function townHall(site: Site, y: number) {
  function wing(x: number, z: number, span: number, pavilion: boolean) {
    const f = frame(site, x, y, z, 19.93);
    f.box(limestone, 0, 10.76, -.63, span, 21.52, 2.06);
    f.box(shade, 0, -1.79, -.72, span, 3.63, 1.95);
    for (const h of [1.3, 7.62, 14.58, 21.6]) {
      f.box(shade, 0, h - .34, .49, span + .51, .53, .63, 'f');
      f.box(trim, 0, h, .59, span + .72, .39, 1.29, 'lrfud');
    }
    row(pavilion ? 3 : 13, pavilion ? 10.8 : span, u => {
      for (const h of [1.69, 8.27, 15.25]) arcade(site, f, u, h, .52, 2.42, 5.18);
    });
    f.roof(slate, 0, 21.82, -7.41, span + .46, 17, pavilion ? 11.95 : 7, pavilion ? .68 : .97, .66);
    row(Math.round(span / .63), span, u => f.box(limestone, u, 21.18, .77, .31, .44, .51, 'lrfd'));
    if (!pavilion) {
      row(13, span - .7, (u, i) => {
        const paint = i % 2 ? dim(slate, 1.27) : limestone;
        f.box(paint, u, 23.93, -.24, 2.74, 4.12, 2.24);
        f.box(glass, u, 23.81, .94, 1.92, 3.16, .13, 'f');
        f.box(trim, u, 23.81, 1.02, .12, 3.24, .07, 'f');
        f.box(trim, u, 24.37, 1.04, 1.96, .13, .08, 'f');
        f.peak(paint, u, 25.89, .94, 1.51, i % 2 ? .51 : 1.16);
      });
      return;
    }
    for (const k of sides) {
      const u = k * 6.73;
      for (const h of [8.42, 15.37]) {
        f.box(shade, u, h + 2.47, .5, 1.74, 4.94, .14, 'f');
        figure(site, f.at(u, h + .2, .93), 4.19, trim);
      }
      f.box(trim, k * 7.97, 14.54, .54, .64, 14.38, .71);
      wheel(site, f, k * 4.13, 27.64, .29, 1.07, iron, 12);
      f.box(limestone, u, 28.49, -6.19, 1.83, 13.79, 2.81);
      for (const h of [32, 34.65, 35.36]) f.box(trim, u, h, -6.19, 2.18, .49, 3.17);
    }
    f.box(limestone, 0, 25.82, -.52, 4.55, 7.85, 2.52);
    arcade(site, f, 0, 22.43, .84, 3.1, 6.53);
    f.peak(trim, 0, 29.73, .83, 2.42, 1.96);
    f.box(iron, 0, 34.75, -1.94, 11.29, .14, .17);
    row(23, 11.3, u => f.box(iron, u, 34.21, -1.94, .11, 1.19, .12));
  }
  wing(104, -230.3, 48, false);
  wing(72.76, -235.6, 16.43, true);
  wing(133.55, -214.04, 16.74, true);
  const west = frame(site, 84.28, y, -299.77, 109.93);
  west.box(limestone, 0, 10.64, -1.36, 113.7, 21.48, 3.03);
  west.box(slate, 0, 24.71, -.22, 113.7, 6.53, .84);
  row(29, 113.7, u => {
    for (const h of [1.8, 8.22, 15.23, 22.37]) west.panel(0, u, h, .3, 2.82, h > 22 ? 3.51 : 5.39);
    west.peak(trim, u, 25.84, .45, 1.54, 1.39);
  });
  for (const h of [1.3, 7.62, 14.58, 21.6]) west.box(trim, 0, h, .48, 114, .43, 1.04);

  // HV-W. Garden balustrade and the equestrian bronze on its own plinth.
  const garden = frame(site, 104, y, -230.3, 19.93);
  for (const h of [.68, 1.73]) garden.box(trim, 0, h, 14.11, 71, .26, .61);
  garden.box(limestone, 0, .16, 14.11, 71, .86, .54);
  row(105, 71, u => garden.box(limestone, u, 1.22, 14.11, .28, 1, .32, 'lrf'));
  const horse = frame(site, 119, y, -208.9, 19.93);
  horse.box(limestone, 0, 3.05, 0, 3.56, 6.1, 2.31);
  for (const h of [.45, 5.55, 6.1]) horse.box(trim, 0, h, 0, 4.19, .4, 2.77);
  for (const k of sides) for (const j of sides) {
    const foot = k + j * .23, knee = k * .78 + .34;
    horse.bar(bronze, foot, 6.26, j * .32, knee, 6.98, j * .37, .18);
    horse.bar(bronze, knee, 6.98, j * .37, k * .98, 7.74, j * .32, .32);
    horse.bar(bronze, 1.48, 8.58, j * .25, .32, 8.92, j * .35, .073);
  }
  horse.box(bronze, 0, 7.86, 0, 2.74, 1.03, 1.01);
  horse.bar(bronze, .98, 7.91, 0, 1.58, 9.21, 0, .72);
  horse.bar(bronze, 1.46, 9.2, 0, 2.43, 8.95, 0, .52);
  horse.bar(bronze, -1.23, 8.14, 0, -1.82, 6.79, 0, .35);
  figure(site, horse.at(0, 8.21), 1.76, bronze);
  plant(site, garden, [-32, -27, -17, -8, 2, 13, 29, 33], 11.73, 10.87);
}

// GV-T. The row of ten oculi belongs to the raised stage house above
// a second, lower zinc roof. Three blind recesses towards the east.
export function theatre(site: Site, y: number) {
  const f = frame(site, -203.46, y, -365.83, 23.06);
  if (site.detail < 2) {
    f.roof(slate, 0, 23.95, -8, 33.74, 17.42, 3.18, 1, .31);
    return;
  }
  const mahogany = hex(0x602e2b);
  f.box(limestone, 0, 12, .12, 33.6, 24, .7);
  for (const h of [5.33, 14.09, 17.63, 23.91]) f.box(trim, 0, h, .62, 33.84, .34, .75, 'lrfud');
  row(9, 33.5, u => {
    arcade(site, f, u, .24, .62, 2.69, 4.74);
    for (const h of [6.57, 10.93, 15.06]) {
      const tall = h > 15 ? 1.62 : 2.43;
      f.box(mahogany, u, h + tall / 2, .57, 1.72, tall, .14, 'f');
      for (const k of sides) {
        f.box(glass, u + k * .38, h + tall / 2, .67, .64, tall - .2, .07, 'f');
        f.box(trim, u + k * .95, h + tall / 2, .62, .2, tall + .37, .39, 'lrf');
      }
      f.box(trim, u, h + tall + .17, .66, 2.25, .26, .63, 'fud');
    }
  });
  f.roof(slate, 0, 17.78, .56, 34, 1.43, 1.1, .98, .36);
  row(10, 33.43, (u, i) => {
    wheel(site, f, u, 21.46, .61, .92, trim, 12);
    if (i > 5 && i < 9) f.box(shade, u, 21.46, .67, 1.66, 1.66, .1, 'f');
  });
  const roof = (t: number, u: number) => f.at(u, 24 + 3.16 * Math.sin(t), -8 + 8.91 * Math.cos(t));
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 8, b = (i + 1) * Math.PI / 8;
    site.m.face(slate, [0, 1, 0], roof(a, -16.84), roof(b, -16.84), roof(b, 16.84), roof(a, 16.84));
    for (const k of sides) {
      const u = k * 16.84;
      site.m.face(slate, [k, 0, 0], roof(a, u), roof(b, u), f.at(u, 24, -8));
    }
    row(19, 33.5, u => site.m.bar(iron, roof(a, u), roof(b, u), .08));
  }
  const p = f.at(-2.24, 26.87, -8);
  site.m.turn(slate, p, [[2.2, 0], [2, 1.06], [0, 1.07]], 8);
  row(8, Math.PI * 2, a => f.box(iron, -2.24 + Math.cos(a) * 1.77, 28.68, -8 + Math.sin(a) * 1.77, .19, 1.64, .19));
  site.m.turn(slate, p, [[0, 2.56], [2.41, 2.56], [0, 3.83]], 8);
}
