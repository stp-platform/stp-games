import { dim, hex, type Paint, type V } from '../../../../cities/mason';
import type { Site } from '../../../../cities/street';
import { frame, limestone, shade, sides, trim } from '../../parts/streets/architecture';

type Wall = ReturnType<typeof frame>;
const glass = hex(0x28293a), joint = hex(0x68594f);

// Stone on either side of a recessed pointed light. The inner bevel falls
// back to the glazing. Successive outer orders of a portal step forward.
export function lancet({ m }: Site, f: Wall, u: number, y: number, z: number, width: number,
  height: number, orders = 1, colour = glass) {
  const r = width / 2, rise = Math.min(r * 1.34, height * .46), spring = y + height - rise;
  const w = Math.min(.33, r * .26), steps = width > 3 ? 4 : 2;
  f.box(colour, u, (y + spring) / 2, z, width, spring - y, .04, 'f');
  for (const k of sides) {
    const at = (i: number, order: number, front = 0) => {
      const t = Math.max(0, i) / steps;
      return f.at(u + k * (1 - t * t) * (r + w * order),
        i < 0 ? y : spring + t * (rise + w * order), z + .02 + w * (order + front));
    };
    for (let i = -1; i < steps; i++) {
      if (i >= 0) m.face(colour, f.out, f.at(u, spring, z + .02), at(i, 0), at(i + 1, 0));
      for (let n = 0; n < orders; n++) {
        m.face(n ? shade : joint, f.out, at(i, n), at(i + 1, n), at(i + 1, n + .48, .6), at(i, n + .48, .6));
        m.face(n % 2 ? limestone : trim, f.out, at(i, n + .48, .6), at(i + 1, n + .48, .6), at(i + 1, n + 1), at(i, n + 1));
      }
    }
    if (width > 3) f.box(trim, u + k * (r + w * .55), spring, z + w, w * 2, w, w * 1.8, 'lrfud');
  }
}

// The spoke count, inner wheel and projecting archivolt differ between
// the west window and the two roses above the Saint-Étienne portal.
export function rose({ m }: Site, f: Wall, x: number, h: number, d: number, r: number, n: number) {
  const polar = (i: number, radius: number, z: number) => {
    const t = i * Math.PI * 2 / n;
    return f.at(x + Math.cos(t) * r * radius, h + Math.sin(t) * r * radius, d + z);
  };
  for (let i = 0; i < n; i++) {
    m.face(glass, f.out, f.at(x, h, d), polar(i, 1, 0), polar(i + 1, 1, 0));
    const ring = (a: number, b: number, back: number, front: number, paint: Paint) =>
      m.face(paint, f.out, polar(i, a, back), polar(i + 1, a, back), polar(i + 1, b, front), polar(i, b, front));
    ring(.91, .98, .02, .4, joint);
    ring(.98, 1.07, .4, .33, trim);
    ring(.49, .545, .1, .17, limestone);
    ring(.14, .215, .1, .24, trim);
    m.bar(limestone, polar(i, i % 2 ? .52 : .18, .13), polar(i, .95, .13), r * .037);
    if (r > 4) for (const j of [i, i + 1]) {
      m.face(trim, f.out, polar(j, .56, .2), polar(i + .5, .81, .24),
        polar(i + .5, .91, .22), polar(j, .61, .2));
    }
  }
}

// A flared mantle on a plinth. Heads have no features.
export function figure({ m }: Site, p: V, h: number, paint = limestone) {
  m.turn((ring, side) => ring === 0 || side === 2 ? dim(paint, .72) : paint, p,
    [[h * .19, 0], [h * .13, h * .1], [h * .11, h * .7], [h * .16, h * .77],
      [h * .066, h * .83], [h * .088, h * .93], [0, h]], 5);
}
