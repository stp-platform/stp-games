import { hex } from '../../../cities/mason';
import type { Site } from '../../../cities/street';
import { frame, limestone, recess, row, shade, sides, slate, trim } from '../parts/streets/architecture';
import { building } from '../parts/streets/building';
import type { Building } from '../parts/streets/layout';
import type { Sites } from '../parts/streets/part';
import { texture } from '../parts/streets/surfaces';

const iron = hex(0x232428), glass = hex(0x38474e), gate = hex(0x123834);
const balcony = 22.85, cornice = 33.25, ridge = 35.56;
type Wall = ReturnType<typeof frame>;

// V222 from below, V276 looking back. The two halves of the brick
// frontage share a balcony with the stone return on the downhill side.
// Work in absolute elevations here. The pavement rises under the shops.
function opening(f: Wall, tier: number, u: number, h: number, high: number, brick: boolean) {
  const { box } = f;
  const w = brick ? 1.22 : 1.31;
  box(glass, u, h, .04, w, high, .032, 'f');
  if (tier < 2) return;
  const sill = h - high / 2;
  box(shade, u, h + high / 2 - .09, .072, w, .18, .05, 'f');
  box(trim, u, h + high / 2 + .05, .16, w + .24, .19, .29, 'fd');
  box(limestone, u, sill, .19, w + .24, .11, .36, 'fu');
  box(iron, u, sill + .49, .29, w + .12, .074, .09, 'fu');
  for (const k of sides)
    box(trim, u + k * (w + .1) / 2, h, .135, .1, high, .21, k < 0 ? 'fr' : 'fl');
  if (tier < 3) return;
  box(limestone, u, h, .085, .062, high, .084, 'f');
  box(trim, u, h + .44, .089, w, .055, .069, 'f');
  row(5, w, p => box(iron, u + p, sill + .25, .278, .044, .49, .035, 'f'));
}

function gatehouse(f: Wall, tier: number) {
  const { box } = f;
  box(recess, 0, 19.64, .07, 2.62, 6.14, .07, 'f');
  box(gate, 0, 19.63, .11, 2.44, 5.89, .08, 'f');
  box(iron, 0, 20.58, .23, 2.45, .13, .18, 'fd');
  if (tier < 2) return;
  for (const k of sides) {
    box(limestone, k * 1.37, 19.65, .22, .23, 6.18, .36, k < 0 ? 'fr' : 'fl');
    box(glass, k * .53, 21.5, .16, .94, 1.59, .08, 'f');
    box(recess, k * .57, 18.65, .17, 1, 3.28, .072, 'f');
    box(gate, k * .57, 18.65, .22, .82, 3.04, .061, 'f');
    box(shade, k * .15, 18, .28, .073, .39, .097, 'lrf');
  }
  row(7, 2.29, p => box(iron, p, 21.5, .24, .052, 1.88, .08, 'f'));
}

function elevation(site: Site, b: Building, left: number, right: number, bays: number[], brick: boolean, door = false) {
  const { m, detail } = site;
  const [x,z] = b.rings[0][left], [a,c] = b.rings[0][right];
  const span = Math.hypot(a - x, c - z);
  const f = frame(site, (x + a) / 2, 0, (z + c) / 2, Math.atan2(c - z, a - x) * 180 / Math.PI);
  const { at, box, out } = f;
  // Where the map has several short chords, the long chord runs
  // just outside the wall. Keep the stone return behind the joinery.
  const foot = brick ? 20.73 : 14.6;
  box(hex(b.wall), 0, (foot + cornice) / 2, .003, span, cornice - foot, .02, 'f');
  if (detail < 2) {
    box(hex(b.wall), 0, (balcony + cornice) / 2, .017, span, cornice - balcony, .019, 'f');
    texture(m, 1, 1, bays.length * 128 - 2, 510);
  }
  m.face(slate, out, at(-span / 2, cornice, .36), at(span / 2, cornice, .36),
    at(span / 2, ridge, .03), at(-span / 2, ridge, .03));
  if (door) gatehouse(f, detail);
  if (!detail) return;
  for (const t of bays) {
    const u = (t - .5) * span;
    if (!door) {
      if (!brick) opening(f, detail, u, 17.64, 1.92, false);
      opening(f, detail, u, brick ? 21.73 : 20.9, brick ? 1.52 : 1.98, brick);
    }
    if (detail < 2) continue;
    for (let i = 0; i < 4; i++) opening(f, detail, u, balcony + 1.28 + i * 2.6, 1.91, brick);
    box(limestone, u, 34.06, .33, 1.34, 1.61, .57, 'lfur');
    box(glass, u, 34.07, .637, 1.08, 1.34, .052, 'f');
    box(slate, u, 34.9, .36, 1.51, .13, .75, 'fud');
    if (brick && left <= 12) box(hex(0x40522a), u, 33.6, .78, 1.52, .49, .49, 'lfru');
  }
  // Rusticated ground floor on stone, alternating pale bands on brick.
  if (detail > 1) {
    const n = brick ? 3 : 11;
    for (let i = 1; i <= n; i++)
      box(brick ? limestone : shade, 0, balcony - i * .51, .025, span, brick ? .22 : .038, .012, 'f');
  }
  box(limestone, 0, 28.02, .173, span + .06, .14, .33, 'ufd');
  box(trim, 0, cornice, .216, span + .1, .27, .41, 'fd');
  box(shade, 0, balcony - .18, .38, span + .21, .22, .79, 'fd');
  box(trim, 0, balcony, .41, span + .21, .15, .84, 'fud');
  box(iron, 0, balcony + .89, .81, span + .3, .089, .074, 'fu');
  if (detail < 2) return;
  row(Math.ceil(span / (detail === 3 ? .18 : .4)), span, p =>
    box(iron, p, balcony + .46, .78, .046, .82, .068, 'f'));
  row(Math.ceil(span / 1.5), span, p => box(shade, p, balcony - .39, .31, .26, .29, .66, 'flrd'));
}

// The source ring has six sub-2 m edges between the corner and the shop.
// Group them by bay instead of cutting a separate window at every turn.
export const lepicBend: NonNullable<Sites['envelope']> = (site, index, b, _y, ground) => {
  if (index !== 90 && index !== 91) return false;
  const brick = index === 90, base = brick ? 17.7 : 14.81;
  building(site, { ...b, fronts: undefined, height: ridge - base, rise: ridge - cornice }, base, new Map(), ground);
  const face = (left: number, right: number, bays: number[], door = false) =>
    elevation(site, b, left, right, bays, brick, door);
  if (brick) {
    // Six windows in two groups of three with a wider central pier.
    face(15, 13, [.235, .69]);
    face(13, 12, [.19, .82]);
    face(12, 9, [.29, .73]);
    // Door and overlight between the two shops. Both short chords end
    // at the same mapped doorway. The handle is on the uphill leaf.
    const [x,z] = b.rings[0][12], [a,c] = b.rings[0][10];
    const { box } = frame(site, (x+a)/2, 17.91, (z+c)/2, Math.atan2(c-z, a-x) * 180 / Math.PI);
    box(shade, 0, 1.51, .085, 3.4, 3.11, .17, 'f');
    box(recess, 0, 1.46, .199, 2.09, 3.06, .1, 'f');
    if (site.detail) {
      box(glass, 0, 2.67, .278, 1.94, .51, .11, 'f');
      box(trim, 0, 3.06, .31, 2.34, .16, .38, 'fd');
      for (const k of sides) {
        box(limestone, k * 1.094, 1.46, .291, .21, 3.06, .32, 'frl');
        box(hex(0x774637), k * .459, 1.15, .29, .82, 2.34, .08, 'f');
      }
      if (site.detail > 1) box(hex(0xc9a365), .18, 1.1, .37, .074, .31, .083);
    }
  } else {
    face(19, 18, [.17, .5, .83]);
    face(18, 16, [.51]);
    face(16, 12, [.5], true);
  }
  return true;
};
