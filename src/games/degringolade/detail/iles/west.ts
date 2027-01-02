import { hex } from '../../../../cities/mason';
import type { Site } from '../../../../cities/street';
import { frame, limestone, recess, row, shade, sides, slate, trim } from '../../parts/streets/architecture';
import type { Structure } from '../../parts/streets/layout';
import { figure, lancet, rose } from './tracery';

type Wall = ReturnType<typeof frame>;
const wood = hex(0x382524);

export function portal(site: Site, f: Wall, u: number, d: number, scale: number) {
  lancet(site, f, u, 0, d, 8 * scale, 12.6 * scale, 5, shade);
  for (const k of sides) {
    f.box(wood, u + k * 1.63 * scale, 2.87 * scale, d + .12, 3.12 * scale, 5.74 * scale, .13, 'f');
    for (let j = 0; j < 4; j++) {
      figure(site, f.at(u + k * (3.68 + j * .44) * scale, 1.2 * scale, d + .48 + j * .3), 3.93 * scale);
    }
  }
  f.box(limestone, u, 2.97 * scale, d + .32, .56, 5.94 * scale, .61);
  figure(site, f.at(u, 1.15 * scale, d + .74), 4.12 * scale, trim);
  for (let i = 0; i < 3; i++) {
    const h = (5.94 + i * 1.87) * scale;
    f.box(limestone, u, h, d + .21, (7.84 - i * .91) * scale, .27, .45);
    // Banded tympanum. Keep only the main folds from the road.
    row(9 - 2 * i, (7 - 1.7 * i) * scale, x => f.box(limestone, u + x, h + .84 * scale, d + .15, .36 * scale, 1.32 * scale, .24));
  }
}

function arcade(f: Wall, u: number, d: number, span: number, count: number) {
  f.box(recess, u, 40.22, d, span, 7.88, .08, 'f');
  row(count, span, x => {
    const w = span / count;
    f.box(limestone, x + u - w / 2, 39.59, d + .53, .34, 6.84, .48, 'lrf');
    f.box(trim, x + u - w / 2, 42.66, d + .55, .57, .42, .58, 'lrfud');
    for (const k of sides) f.bar(trim, x + u + k * w / 2, 42.77, d + .53, x + u, 44.13, d + .53, .26);
  });
  for (const h of [35.85, 44.47]) f.box(trim, u, h, d + .5, span + .4, .72, 1.31, 'lrfud');
}

// ND-W and West2025. Recessed dark bell chambers behind pairs of stone
// arches, with individual sound baffles on the exposed sides.
function tower(site: Site, ground: number, part: Structure) {
  const [, x, z, w, d, top, , angle] = part;
  const core = frame(site, x, ground, z, angle);
  core.box(limestone, 0, 22.5, 0, w, 45, d);
  core.box(shade, 0, (top + 45) / 2, 0, w - 1.18, top - 45, d - 1.18);
  // Lower blind arcature of the south return, visible from the quay.
  row(5, w - 2.76, x => {
    lancet(site, core, x, 3.25, d / 2 + .23, 1.31, 8.68, 1, shade);
    core.box(limestone, x, 6.64, d / 2 + .37, .84, 6.26, .21);
  });
  for (let k = 0; k < 4; k++) {
    const f = frame(site, x, ground, z, angle + k * 90);
    const span = k % 2 ? d : w, depth = (k % 2 ? w : d) / 2;
    const front = depth - .56;
    for (const side of sides) {
      const u = side * span * .19;
      lancet(site, f, u, 45.74, front, span * .263, 19.79, 2, recess);
      for (let h = 47; h < 63; h += 2.46) {
        f.box(slate, u, h, front + .25, span * .27, .32, .53, 'fud');
      }
      for (const du of [.406, .49]) f.box(limestone, span * side * du, 56.12, depth, 1.09, 21.3, 1.18, 'lrfu');
      f.box(trim, span * side * .446, 63.32, depth, 2.62, .64, 1.51);
    }
    f.box(trim, 0, 54, depth, .61, 17, .77);
    f.box(limestone, 0, 66.97, depth - .22, span, 2.12, 1.16);
    for (const h of [45.2, 67.52, top - .25]) f.box(trim, 0, h, depth, span + 1.55, .51, 1.64, 'lrfud');
    row(16, span, u => f.box(shade, u, 68.27, depth + .46, .44, .5, .17, 'f'));
    if (k === 0 || k === 2) {
      arcade(f, 0, depth + .08, span, 6);
      for (const side of sides) {
        lancet(site, f, side * 2.13, 20.1, depth + .11, 3.24, 13);
        f.box(limestone, side * (span / 2 - .48), 22.4, depth + .45, 1.93, 44.8, 1.95);
      }
      for (const h of [13.98, 19.46, 35.52]) f.box(trim, 0, h, depth + .46, span + 1.7, .55, 2.29, 'lrfud');
    }
  }
}

export function westFront(site: Site, ground: number, parts: Structure[]) {
  for (const towerPart of parts.slice(0, 2)) tower(site, ground, towerPart);
  const [, x, z, , , , , a] = parts[2];
  const f = frame(site, x, ground, z, a + 90);
  f.box(limestone, 0, 22.5, 0, 15.6, 45, 16.5);
  f.box(limestone, 0, 22.5, 7.64, 42.5, 45, 2.46);
  for (const u of [-20.45, -6.9, 6.9, 20.45]) {
    f.box(limestone, u, 22.5, 9.23, 1.89, 45, 2.01);
    for (const h of [12.8, 23.4, 34.73, 44.81]) f.box(trim, u, h, 9.53, 2.19, .44, 2.32);
    f.roof(limestone, u, 23.48, 9.53, 2.15, 2.38, 2, .04, .04);
  }
  row(3, 41, (u, i) => {
    portal(site, f, u, 8.95, i === 1 ? 1 : .88);
    if (i === 1) rose(site, f, 0, 27.45, 8.94, 5.76, 24);
    else {
      for (const k of sides) lancet(site, f, u + k * 2.21, 20.24, 8.94, 3.33, 9.24, 2);
      rose(site, f, u, 31.37, 8.96, 1.97, 10);
      figure(site, f.at(u, 20.85, 9.8), 3.3, trim);
    }
    arcade(f, u, 8.98, 11.72, i === 1 ? 7 : 6);
  });
  f.box(hex(0x594d40), 0, 16.8, 10.34, 42.52, 4.4, .32);
  for (const h of [13.85, 19.91, 34.88, 44.35]) f.box(shade, 0, h, 9.79, 43.1, .73, 2.68, 'lrf');
  row(28, 41.8, u => {
    figure(site, f.at(u, 14.8, 10.83), 3.78, hex(0xb6a58e));
    f.box(trim, u - .74, 16.7, 10.79, .2, 4.24, .54, 'lrf');
  });
  for (const h of [14.43, 18.92, 20.27, 35.5, 44.92]) f.box(trim, 0, h, 9.98, 43.2, .46, 2.63, 'lrfud');
  row(62, 42, u => f.box(limestone, u, 19.61, 11, .25, 1.12, .33, 'lrf'));
}
