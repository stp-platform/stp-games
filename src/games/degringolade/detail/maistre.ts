import { dim, hex, type Paint } from '../../../cities/mason';
import type { Site } from '../../../cities/street';
import { frame, shade, slate, trim } from '../parts/streets/architecture';
import { prop } from '../parts/streets/street';
import { texture } from '../parts/streets/surfaces';

const asphalt = hex(0x6b6866), wood = hex(0x604a36), stone = hex(0xdbcebd);

// V1378, JM and JM-bend. The camera still looks down Joseph de Maistre
// on the approach to the turn onto Lepic. The road bends at the cemetery.
export function maistre(site: Site) {
  const { m, detail } = site;
  const span = (x: number, z: number, a: number, b: number) => ({
    ...frame(site, (x + a) / 2, 0, (z + b) / 2, Math.atan2(b - z, a - x) * 180 / Math.PI),
    w: Math.hypot(a - x, b - z),
  });
  // OSM 48674043, 683874905 and 33237632. Pick up the branch at 89 m.
  for (const f of [span(-78.4, -42.5, -158.3, -85.9), span(-158.3, -85.9, -167.6, -101.6),
    span(-167.6, -101.6, -176.1, -130.3)]) {
    f.box(asphalt, 0, -.11, 0, f.w + 1.3, .2, 6, 'u');
    for (const k of [-1, 1]) f.box(stone, 0, -.07, k * 4.77, f.w + 1.4, .24, 3.54, 'ufb');
  }

  // The far elevations in the regular sectors have a base taken from
  // the nearest uphill point on Lepic. Continue them down to this walk.
  const base = (x: number, z: number, a: number, b: number, h: number, paint: Paint) => {
    const f = span(x, z, a, b);
    f.box(paint, 0, h / 2, 0, f.w, h, .21, 'f');
    if (detail) f.box(dim(paint, .66), 0, h - .2, .25, f.w, .26, .67, 'fd');
  };
  base(-79.8, -36.2, -98.1, -45.7, 3.3, wood);
  base(-98.1, -45.7, -112.5, -53.2, 3.3, hex(0x4d413c));
  base(-116.4, -53.9, -125.7, -58.7, 3.9, stone);
  base(-93.6, -57.2, -81.5, -50.7, 4.5, shade);

  // Two returns outside the original visible sectors. The second
  // envelope has nine mapped levels and no confirmed construction date.
  const east = span(-113.2, -67, -94, -57);
  east.box(stone, 0, 12.4, -3.79, east.w, 24.8, 7.6, 'fru');
  east.box(slate, 0, 25.9, -3.91, east.w, 2.2, 7.75, 'fru');
  if (detail) {
    for (const k of [-1, 0, 1]) {
      east.box(trim, k * east.w / 3, 11.08, .13, east.w / 3, 17.44, .11, 'f');
      texture(m, 1, 1, 254, 638);
    }
    east.box(shade, 0, 6.13, .59, east.w, .35, 1.2, 'ufd');
    east.box(wood, 0, 7.1, 1.07, east.w, .23, .11, 'f');
  }
  const corner = span(-144.7, -83.3, -113.2, -67);
  corner.box(stone, 0, 14.72, -6, corner.w, 29.44, 12, 'lruf');

  // OSM 187783772 and 187783793. Long, low masonry with a coping.
  for (const f of [span(-127.6, -61.1, -151.1, -73.3), span(-151.1, -73.3, -167.6, -67.8),
    span(-201.6, -56.4, -178.8, -78.4), span(-178.8, -78.4, -175.3, -106)]) {
    f.box(shade, 0, 1.58, 0, f.w, 3.18, .5, 'fb');
    f.box(stone, 0, 3.25, 0, f.w + .15, .21, .68, 'ufb');
  }
  const far: Site = { ...site, detail: 0 };
  for (const [x, z, height] of [[-198.6, -70.7, 17], [-189.7, -89.1, 12], [-194.7, -94.4, 12],
    [-199.6, -99.9, 15], [-188, -121.1, 7], [-147.6, -91.4, 9], [-148.5, -115.6, 20]])
    prop(far, { kind: 0, at: [x, z], height, angle: 0 }, 0, true, 1.49);

  // Shade the existing row of cafe tables at the fork. Keep the canvas
  // lower than the oak crown, with the mast behind the seats.
  if (detail < 2) return;
  for (const [x, z] of [[-26.78, -20.7], [-29.58, -22.2]]) {
    m.base = [x, 0, z];
    m.use('wood');
    m.box(wood, [x + .37, 1.22, z - .68], [.076, 2.48, .076], 0);
    m.use('matte');
    m.turn((i, j) => i && j % 2 ? stone : trim, m.base, [[1.51, 2.12], [1.51, 2.29], [0, 2.69]], 8);
  }
}
