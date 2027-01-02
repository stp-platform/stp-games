import { chance, dim, hex, type Paint, type V } from '../../../cities/mason';
import type { Sites } from '../parts/streets/part';
import { texture } from '../parts/streets/surfaces';
import { street } from '../parts/streets/street';

const up: V = [0, 1, 0];
const chalk = hex(0xe6e2d6), edge = hex(0xbbb8ad), iron = hex(0x323539);
const tar = hex(0x494b50), rim = hex(0x757677);
type Surface = NonNullable<Sites['surface']>;
type Place = 'iles' | 'montmartre' | 'invalides';

// Stations from mapped crossings. A crossing can straddle two survey
// links. Cut the bars along the same grade as the playable surface.
export function roadway(id: Place, crossings: number[]): Surface {
  return (site, a, b, c, crossing, station, bridge, kerbs, paving) => {
    const fabert = id === 'invalides' && station > 975 && station < 1442;
    // T2253, V2207. Small setts laid in fans continuing across Pont Marie.
    const marie = id === 'iles' && station > 2206 && station < 2308;
    const fan = fabert || marie || id === 'iles' && station > 1194 && station < 1302 ||
      id === 'invalides' && station > 2260 && station < 2657;
    const surface = fan || paving === 'fan' ? 'granite' : paving === 'square' ? 'small' : paving;
    // The two open stairwells at Petit Pont occupy the outer half of
    // this walk. Stop its slab at the cycleway so the steps are visible.
    const stationWalk = id === 'iles' && station > 687.58 && station < 702.72;
    // V877. The curb and white crossings stand out against the darker
    // bridge asphalt. Fade the colour into the adjoining road links.
    const distance = Math.abs(station - 878);
    const asphaltTint = id === 'iles' && distance < 59 ? .91 + .09 * distance / 59 : 1;
    const drawing = stationWalk ? {
      ...site, room: (s: number, side: number) => side > 0 ? 6.61 : site.room(s, side),
    } : asphaltTint < 1 ? { ...site, asphaltTint } : site;
    street(drawing, a, b, c, crossing, station, bridge, kerbs, surface);
    const { m, detail } = site;
    if (!detail) return;
    const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
    const vx = dx / length, vz = dz / length;
    const start = station - length / 2;
    const point = (s: number, u: number, y: number): V =>
      [a[0] + s * vx - u * vz, a[3] + s * (b[3] - a[3]) / length + y, a[1] + s * vz + u * vx];
    const band = (t: Paint, l: number, r: number, h: number, p = 0, q = length) => {
      m.face(t, up, point(p,l,h), point(q,l,h), point(q,r,h), point(p,r,h));
    };
    m.base = point(0, 0, 0);
    m.use('felt');
    const left = -a[4], right = a[2] + left;
    // Carry the granite across the outside of a bend (Vauban, V2313).
    // The wedge between adjacent links sits on a level asphalt triangle.
    if (detail > 1 && (surface === 'granite' || surface === 'small')) {
      const x = c[0] - b[0], z = c[1] - b[1], next = Math.hypot(x, z);
      const turn = vx * z - vz * x;
      if (Math.abs(turn) > .015 * next) {
        const p = turn > 0 ? left : right, q = turn > 0 ? -b[4] : b[2] - b[4];
        const from = (r: number) => point(length, p * r, .0035);
        const to = (r: number): V => [b[0] - z * q * r / next, b[3] + .0035, b[1] + x * q * r / next];
        const width = Math.hypot(vz * p - z * q / next, vx * p - x * q / next);
        // Separate radial courses keep the pattern legible at the apex.
        for (const [l, r] of [[.03,.23],[.23,.54],[.54,1]]) {
          m.face(hex(0x85817d), up, from(l), to(l), to(r), from(r));
          texture(m, 899, surface === 'granite' ? 166 : 461,
            Math.min(121, 16 * width * (r + l)), Math.min(242, 19 * (r - l) * Math.abs(p + q)));
        }
      }
    }
    const span = id === 'montmartre' ? 1.24 : 1.72;
    for (const s of crossings) {
      const p = Math.max(0, s - start - span), q = Math.min(length, s - start + span);
      if (q - p < .002) continue;
      const n = Math.max(3, Math.floor(a[2] - .26));
      for (let j = 0; j < n; j++) {
        const u = (left + right + 1 - n) / 2 + j;
        const colour = dim(chalk, .85 + .14 * chance(s, j));
        band(colour, u - .235, u + .235, .028, p, q);
        if (detail === 3 && p > 0) {
          const chip = .16 * chance(s, j, 1);
          band(tar, u - .16, u - .091, .031, p, Math.min(p + chip, q));
        }
      }
    }
    // V687. Short lane dividers on the pink two-way cycleway.
    if (id === 'iles' && station > 637 && station < 824) {
      for (let p = Math.ceil((start - 1.32) / 4.6) * 4.6 - start; p < length; p += 4.6)
        band(edge, right + 1.08, right + 1.17, .046, Math.max(p, 0), Math.min(length, p + 1.32));
    }
    // V2504. The solid line starts below the pylon. Follow the first
    // lane division through both changes of grade on the bridge deck.
    if (id === 'iles' && station > 2490 && station < 2617) {
      const divider = left + a[2] / 3;
      band(edge, divider - .073, divider + .073, .018);
    }
    // V2207. The weathered chevrons lie on asphalt before the setts.
    // Keep their silhouette through the intermediate road mesh.
    if (id === 'iles' && station > 2199 && station < 2214) {
      for (const tip of [2207.6, 2208.56]) {
        const end = tip - start, p = Math.max(0, end - .72), q = Math.min(length, end - .06);
        if (p >= q) continue;
        for (const side of [-1, 1]) {
          const at = (s: number, u: number) => point(s, right - 1.12 + side * (.84 * (end - s) + u), .021);
          m.face(dim(chalk, tip < 2208 ? .83 : .91), up, at(p, 0), at(q, 0), at(q, .23), at(p, .23));
        }
      }
    }
    if (detail < 2) return;
    if (marie) {
      // The bedding drains into a dark joint along each kerbstone.
      band(iron, left + .025, left + .13, .012);
      band(iron, right - .13, right - .025, .012);
      // The right-hand cycle lane has its own short, worn edge marks.
      for (let p = 4.3 * Math.floor(start / 4.3) - start; p < length; p += 4.3) {
        if (p + 1.78 > 0) band(edge, right - 1.66, right - 1.54, .016, Math.max(p, 0), Math.min(length, p + 1.78));
      }
    }
    // V877 and T915. No lettering on the bridge. Clip the forward
    // arrows to their links so the paint follows both grades.
    if (id === 'iles' && station > 879 && station < 937) {
      const axis = left + (right - left) * .36;
      // The inner of the paired lines. The other runs by the gutter.
      band(edge, left + .58, left + .685, .016);
      const mid = (left + right) / 2;
      // Widen the dashes on the bus side in phase with the lane paint.
      for (let p = 9 * Math.floor(start / 9) - start; p < length; p += 9)
        if (p + 2.8 > 0) band(chalk, mid - .14, mid + .14, .018, Math.max(0, p), Math.min(length, p + 2.8));
      for (const tip of [893, 925]) {
        const s = tip - start, tail = Math.max(0, s - 3.62), neck = Math.min(length, s - 1.18);
        if (neck > tail) band(chalk, axis - .105, axis + .105, .019, tail, neck);
        const l = Math.max(0, s - 1.18), r = Math.min(s, length);
        if (r > l) {
          const wing = (p: number, k: number) => point(p, axis + k * (.02 + .42 * (s - p)), .019);
          m.face(chalk, up, wing(l, -1), wing(r, -1), wing(r, 1), wing(l, 1));
        }
      }
    }
    if (id === 'montmartre' && station > 784 && station < 817) {
      for (let p = Math.ceil((start - 1.6) / 5) * 5 - start; p < length; p += 5)
        band(edge, -.087, .087, .017, Math.max(p, 0), Math.min(p + 1.6, length));
    }
    // The long white line beside the counterflow lane, interrupted
    // parking marks and the yellow edge at the Palais corner.
    if (id === 'invalides' && station > 280 && station < 830) {
      band(edge, left + 2.39, left + 2.5, .017);
      band(edge, left + 2.65, left + 2.73, .017);
    }
    if (id === 'iles' && station > 1080 && station < 1186)
      band(hex(0xe0bc5d), left + .31, left + .49, .022);
    if (fabert && station > 1366 && station < 1397) {
      for (let p = Math.ceil((start - .65) / 1.38) * 1.38 - start; p < length; p += 1.38)
        band(hex(0xd6ab52), right - .21, right - .075, .023, Math.max(p, 0), Math.min(p + .65, length));
    }
    if (id === 'iles' && station < 282 || id === 'invalides' && station < 273 || fabert) {
      for (let p = Math.ceil((start - 1.21) / 4.52) * 4.52 - start; p < length; p += 4.52)
        band(edge, left + .54, left + .65, .017, Math.max(p, 0), Math.min(p + 1.21, length));
    }

    // Estimated service covers and repaired joints, flush with the
    // slope. Keep the individual grooves for the nearest district only.
    const first = Math.ceil((start - 12) / 34.15);
    const at = first * 34.15 + 12 - start;
    if (at < 0 || at >= length || crossings.some(s => Math.abs(s - start - at) < 2.4)) return;
    const u = left + (right - left) * (.26 + .49 * chance(first, 1));
    const p = (i: number, r: number, h: number) => {
      const a = Math.PI * i / 6;
      return point(at + Math.cos(a) * r, u + Math.sin(a) * r, h);
    };
    const centre = point(at, u, .011);
    m.use('satin');
    for (let j = 0; j < 12; j++) {
      m.face(iron, up, p(j, .382, .01), p(j + 1, .382, .01), p(j + 1, .318, .011), p(j, .318, .011));
      m.face(tar, up, p(j, .318, .011), p(j + 1, .318, .011), centre);
    }
    if (detail === 3) {
      for (let i = -3; i <= 3; i++) {
        const v = u + i * .071, w = Math.sqrt(.082 - (v - u) ** 2);
        band(rim, v - .012, v + .012, .015, at - w, at + w);
      }
      for (const d of [-.152, .152]) band(iron, u - .046, u + .046, .016, at + d - .022, at + d + .022);
    }
  };
}
