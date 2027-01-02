import { hex } from '../../../../cities/mason';
import type { Site } from '../../../../cities/street';
import { frame, gilt, limestone, recess, row, shade, sides, slate, trim } from '../../parts/streets/architecture';
import type { Sites } from '../../parts/streets/part';
import { figure, lancet, rose } from './tracery';
import { portal, westFront } from './west';

type Wall = ReturnType<typeof frame>;
const lead = hex(0x687485), oldLead = hex(0x49566a);

// ND-S and ND-E. Uneven groups above the embankment with an opening
// beside the transept. The individual crowns are estimates.
export function garden(site: Site, f: Wall, trees: number[], depth: number, size: number) {
  const { m } = site;
  m.use('matte');
  for (const [i, u] of trees.entries()) {
    const h = size * (.88 + .11 * Math.sin(4.27 * i)), d = depth + Math.cos(i * 5);
    f.bar(hex(0x524733), u, -.36, d, u + .26, h * .64, d, .38);
    for (const k of sides) {
      const p = u + k * h * .135, r = h * (k > 0 ? .274 : .23);
      f.bar(hex(0x594a39), u, h * .34, d, p, h * .6, d + k * .54, .28);
      const top = hex([0x647533, 0x697939, 0x4c682d, 0x788341][(i + k + 1) % 4]);
      m.turn(j => j < 2 ? hex(0x344827) : top, f.at(p, h * (.68 + k * .08), d + k * .54),
        [[0, -1.23 * r], [.84 * r, -.87 * r], [r, -.1 * r], [.77 * r, .91 * r], [0, 1.36 * r]], 6);
    }
  }
}

// Seen end-on from the Tournelle. The lightweight nave in the survey
// has no radial buttresses or chapel roofs at the east end. Retain them
// even when a single window is smaller than a pixel on the phone.
export function chevet(site: Site, y: number, parts: Parameters<Sites['sites'][number]['draw']>[2]) {
  const [, nx, nz, , , , , a] = parts[7];
  const nave = frame(site, nx, y, nz, a);
  const centre = nave.at(43.6, 0);
  const dark = hex(0x303848);
  site.m.turn(limestone, centre, [[20.5, 0], [20.5, 12.6]], 12);
  site.m.turn(oldLead, centre, [[20.9, 12.6], [11, 19.1]], 12);
  for (let i = 0; i <= 6; i++) {
    const f = frame(site, centre[0], y, centre[2], a - i * 30);
    f.box(limestone, 0, 10.3, 21.5, 1.46, 20.6, 3.4, 'lrfu');
    site.m.turn(trim, f.at(0, 20.6, 21.5), [[1.02, 0], [0, 5.1]], 4);
    f.bar(trim, 0, 20.3, 21.5, 0, 30, 7, 1.34);
    if (i < 6) {
      const bay = frame(site, centre[0], y, centre[2], a - i * 30 - 15);
      bay.box(dark, 0, 7.12, 20.06, 3.68, 7.48, .25, 'f');
      bay.box(dark, 0, 28.4, 7.45, 2.51, 6.45, .22, 'f');
    }
  }
  // The eastern pair of louvres of each belfry face the starting grid.
  for (const [, x, z, width, depth] of parts.slice(0, 2)) {
    const tower = frame(site, x, y, z, a - 90);
    for (const k of sides) {
      const u = k * depth * .203, d = width / 2 + .44;
      tower.box(recess, u, 54.3, d, 3.58, 16.8, .35, 'lrf');
      tower.peak(recess, u, 62.63, d + .18, 1.79, 2.68);
      tower.box(trim, k * (depth / 2 - .54), 64, d, 1.3, 10, 1.71);
    }
    tower.box(shade, 0, 66.7, width / 2 + .54, depth, .82, .3, 'f');
  }
}

// Thin sloping cap above a curved intrados. Leave clear sky between
// the flyer, the lower roof and the pierced head of the chapel.
function flyer({ m }: Site, f: Wall, u: number, radius: number) {
  const foot = radius - 1.6;
  f.box(limestone, u, 9.8, foot, 1.35, 19.6, 3.16);
  f.box(trim, u, 19.64, foot, 1.75, .52, 3.52);
  m.turn(limestone, f.at(u, 19.83, foot), [[.83, 0], [.66, 2.42], [.88, 2.55], [0, 6.9]], 5);
  const end = (k: number, i: number, upper: boolean) => {
    const t = i / 5;
    const h = upper ? 30 - 8.87 * t : 29 - 2.9 * t - 7.58 * t ** 3;
    return f.at(u + k * .5, h, 6.71 + t * (foot - 6.71));
  };
  for (let i = 0; i < 5; i++) {
    for (const k of sides) {
      const a = end(k, i, true), p = end(k, i, false), q = end(k, i + 1, false), b = end(k, i + 1, true);
      const out = f.at(u + k, 0, 0), at = f.at(u, 0, 0);
      m.face(limestone, [out[0] - at[0], 0, out[2] - at[2]], a, p, q, b);
      if (k === 1) {
        m.face(shade, [0, -1, 0], p, q, end(-1, i + 1, false), end(-1, i, false));
        m.face(trim, [0, 1, 0], a, b, end(-1, i + 1, true), end(-1, i, true));
      }
    }
  }
}

function bay(site: Site, f: Wall, u: number, span: number, radius: number, south: boolean) {
  const d = radius - 2;
  if (south) {
    lancet(site, f, u, 19.6, 7.24, span * .64, 10.8);
    f.box(trim, u, 23.53, 7.57, .29, 7.97, .44, 'lrf');
    lancet(site, f, u, 3.22, d + .08, span * .69, 8.19);
    f.box(limestone, u, 6.35, d + .21, .29, 6.26, .38, 'lrf');
    f.peak(limestone, u, 12.5, d + .23, span * .44, 3.03);
  } else {
    f.panel(2, u, 19.6, 7.24, span * .74, 11.51);
    f.panel(2, u, 3.22, d + .08, span * .72, 8.5);
  }
  f.box(trim, u - span / 2, 24.79, 7.23, .62, 15.47, .76, 'lrf');
  f.box(slate, u, 35.16, 6.35, .79, .96, 1.22, 'lrf');
  f.roof(oldLead, u, 35.58, 6.14, 1.26, 1.94, .86, .03, 1);
  f.bar(oldLead, u - span / 2, 33.27, 7.59, u - span / 2, 45.16, 0, .13);
  flyer(site, f, u - span / 2, radius);
}

// ND-S, ND-E. The low chapels, clerestory and steep lead roof step
// inwards independently. The transept gable stands proud of all three.
function transept(site: Site, f: Wall, south: boolean) {
  f.box(limestone, 0, 16.5, 11.85, 15.54, 33, 24.04);
  f.peak(limestone, 0, 32.96, 24.07, 7.93, 12.28);
  f.roof(lead, 0, 33, 11.95, 15.57, 24.05, 12, .006, 1);
  if (south) {
    portal(site, f, 0, 23.98, .83);
    f.peak(limestone, 0, 11.03, 24.3, 4.28, 5.27);
    rose(site, f, 0, 12.63, 24.31, 1.28, 8);
    row(10, 13.14, u => lancet(site, f, u, 12.1, 23.98, 1.01, 4.64));
    rose(site, f, 0, 25, 24.06, 6.47, 24);
    rose(site, f, 0, 36.86, 24.14, 3.13, 12);
  } else {
    f.panel(3, 0, 17.92, 24, 14.19, 14.19);
    f.panel(3, 0, 33.74, 24.14, 6.34, 6.34);
  }
  for (const h of [11.58, 17.58, 32.56]) {
    f.box(shade, 0, h - .28, 24, 16.75, .58, .73, 'f');
    f.box(trim, 0, h, 24.17, 16.84, .51, 1.06, 'lrfud');
  }
  for (const k of sides) {
    const x = k * 7.8;
    f.box(limestone, x, 16.61, 24, 1.95, 33.29, 2.5);
    for (const h of [14, 23.3, 31.61, 35.04]) f.box(trim, x, h, 24, 2.47, .49, 2.92);
    site.m.turn(trim, f.at(x, 32.91, 24), [[1.12, 0], [.97, 2.51], [1.32, 2.65], [.51, 7.78], [0, 11.56]], 6);
    if (south) {
      lancet(site, f, x, 24.38, 25.34, 1.28, 6.18, 1, shade);
      figure(site, f.at(x, 24.6, 25.57), 3.99, trim);
      row(9, 8.2, u => f.box(trim, k * (4.27 + u), 38.84 - u * 1.48, 24.07, .45, .75, .5));
    }
  }
}

// Spire2025. The metal statues climb the four diagonal ridges. The
// two dark open storeys and their pinnacles are separate from the needle.
function spire(site: Site, x: number, y: number, z: number, a: number, tip: number) {
  const { m } = site, f = frame(site, x, y, z, a);
  m.turn(oldLead, f.at(0, 0), [[3.61, 39], [3.43, 48], [2.58, 49], [2.36, 60.78], [2.63, 61.4], [.17, tip - 4], [0, tip]], 8);
  for (const h of [48, 54.53, 60.84]) m.turn(lead, f.at(0, h), [[2.57, -.45], [3.5, -.04], [3.51, .41], [2.54, .65]], 8);
  for (const k of sides) for (const j of sides) {
    f.bar(oldLead, k * 1.76, 42.78, j * 1.76, k * 7.34, 34.24, j * 7.34, .89);
    for (const u of [3.3, 4.98, 6.61]) {
      const h = 45.72 - u * 1.54;
      f.box(slate, k * u, h, j * u, 1.21, .59, 1.21);
      figure(site, f.at(k * u, h + .23, j * u), 3.09, recess);
    }
  }
  for (let i = 0; i < 8; i++) {
    const g = frame(site, x, y, z, i * 45 + 22.5);
    for (const h of [48.58, 55.18]) lancet(site, g, 0, h, 2.48, 1.53, 4.9, 1, recess);
    g.bar(lead, 1.2, 48, 2.83, 1.12, 66.8, 2.51, .4);
    g.bar(lead, 1.08, 61, 2.52, .09, tip - 4, .17, .2);
    g.bar(oldLead, .96, 61, 2.61, 0, 65.3, 2.64, .3);
  }
  for (let h = 64; h < tip - 4; h += 2.06) {
    const r = .16 + (tip - 4 - h) * .08;
    m.turn(slate, f.at(0, h), [[r, -.14], [r + .26, 0], [r, .21]], 8);
  }
  m.turn(gilt, f.at(0, tip - 4), [[.39, 0], [.51, .45], [0, .82]], 8);
  f.box(gilt, 0, tip - 2, 0, .21, 4, .21);
  f.box(gilt, 0, tip - 1.57, 0, 1.69, .23, .2);
}

export const cathedral: Sites['sites'][number]['draw'] = (site, y, parts) => {
  const [, x, z, , , h, base, a] = parts[8];
  westFront(site, y, parts);
  const nave = frame(site, x, y, z, a);
  nave.box(limestone, -6, 16.5, 0, 94, 33, 14.3);
  nave.roof(lead, -6, 33, 0, 94.47, 15.34, 12, 1, .01);
  nave.box(slate, -6, 45.08, 0, 94.47, .39, .41);
  for (const k of sides) {
    const south = k === 1, f = frame(site, x, y, z, a + (south ? 0 : 180));
    f.box(limestone, -6 * k, 6.48, 10.4, 94, 13, 20.8);
    f.roof(lead, -6 * k, 12.92, 10.4, 94, 21.78, 5.55, 1, .58);
    for (const [h, d] of [[12.56, 20.76], [18.25, 16.54], [31.39, 7.21], [32.79, 7.4]]) {
      f.box(shade, -6 * k, h - .31, d, 94, .57, .66, 'f');
      f.box(trim, -6 * k, h, d, 94, .41, 1.12, 'lrfud');
    }
    row(7, 45, u => bay(site, f, k * (u - 30.5), 45 / 7, 22.8, south));
    row(4, 33, u => bay(site, f, k * (u + 24.5), 8.25, 22.8, south));
    transept(site, f, south);
  }
  // The eastern hemicycle is centred on the surveyed apse roof.
  const [cx, , cz] = nave.at(41, 0);
  site.m.turn(limestone, [cx, y, cz], [[20.83, 0], [20.83, 13], [16.54, 18.41], [7.13, 18.43], [7.13, 33], [0, 33]], 18);
  site.m.turn(lead, [cx, y, cz], [[21.12, 12.98], [16.66, 18.55], [7, 18.59]], 18);
  site.m.turn(lead, [cx, y, cz], [[7.78, 32.97], [0, 45]], 18);
  for (let i = 0; i < 6; i++) {
    const f = frame(site, cx, y, cz, a - 15 - i * 30);
    lancet(site, f, 0, 19.39, 7.16, 2.56, 11.08);
    flyer(site, frame(site, cx, y, cz, a - i * 30), 0, 23.8);
  }
  nave.box(slate, 41, 46.57, 0, .18, 4.74, .18);
  spire(site, x, y, z, a, h + base);
  garden(site, nave, [-56, -49, -37, -28, -19, 14, 24, 29, 42, 51, 62], 28, 12.3);
  nave.box(hex(0x60692d), 4, .32, 29.7, 127, .88, 1.41);
  nave.box(shade, 4, -.71, 30, 128, 1.76, .93);
  nave.box(limestone, 4, .19, 30, 128, .18, 1.24);
};
