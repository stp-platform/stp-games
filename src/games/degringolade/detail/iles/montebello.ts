import { hex } from '../../../../cities/mason';
import type { Site } from '../../../../cities/street';
import { frame, row, sides, trim } from '../../parts/streets/architecture';

// MB-21. The paired lights sit below the stone cartouche. Recess the glass
// behind two bevels, leaving the inscription and the portrait off the lintel.
export function lights(site: Site) {
  if (site.detail < 2) return;
  const { m } = site;
  const { at, out, box } = frame(site, -170.45, 6.5, 179.6, -147.38);
  const paint = hex(0x214762), rim = hex(0x58809b), glass = hex(0x9aafba);
  const n = site.detail === 3 ? 16 : 8;
  box(paint, 0, 3.05, .17, 2.48, 1.18, .08, 'lrfud');
  box(rim, 0, 2.95, .22, .086, 1.41, .11, 'lrfud');
  for (const k of sides) {
    const u = k * .615;
    const point = (i: number, r: number, d: number) => {
      const t = i * 2 * Math.PI / n;
      return at(u + r * Math.cos(t), 3.02 + r * Math.sin(t), d);
    };
    for (let i = 0; i < n; i++) {
      const edge = point(i, .43, .32), next = point(i + 1, .43, .32);
      const a = point(i, .34, .23), b = point(i + 1, .34, .23);
      m.face(rim, out, point(i, .48, .21), point(i + 1, .48, .21), next, edge);
      m.face(paint, out, edge, next, b, a);
      m.face(glass, out, a, b, at(u, 3.02, .23));
    }
    box(rim, u, 2.49, .25, 1.01, .061, .091, 'fud');
    box(paint, u, 2.41, .24, 1.05, .072, .086, 'fud');
  }
}

// MB-W and MB-11 show the short upper sunshades above a striped fold
// turning the corner. Lengths and the number of stripes are estimates.
export function terrace(site: Site) {
  if (site.detail < 2) return;
  const { m } = site, ink = hex(0x22232a), wood = hex(0x583929);
  const canvas = (x: number, z: number, angle: number, span: number, bays: number) => {
    const { at, box } = frame(site, x, 6.5, z, angle);
    const n = Math.round(span / .22) * 2;
    const p = (i: number, h: number, d: number) => at((i / n - .5) * span, h, d);
    m.use('matte');
    box(ink, 0, 3.42, .32, span, .51, .29, 'lrfud');
    box(ink, 0, 2.74, 1.63, span, .19, .075, 'lrfud');
    box(wood, 0, .43, .28, span, .79, .18, 'lrfu');
    m.face(ink, [0, -1, 0], p(0, 3.21, .36), p(n, 3.21, .36), p(n, 2.8, 1.63), p(0, 2.8, 1.63));
    for (let i = 0; i < n; i++) {
      m.face(i % 2 ? ink : trim, [0, 1, 0], p(i, 2.8, 1.63), p(i + 1, 2.8, 1.63),
        p(i + 1, 3.21, .36), p(i, 3.21, .36));
    }
    row(bays, span, u => {
      box(ink, u, 6.41, .5, 1.41, .36, .72, 'lrfud');
      if (site.detail === 3) {
        row(7, 1.36, t => box(trim, u + t, 6.54, .87, .064, .117, .022, 'f'));
        row(5, span / bays, t => box(trim, u + t, 2.58, 1.54, .062, .098, .069, 'lrf'));
      }
    });
  };
  canvas(-78.9, 245.95, -143.94, 11.38, 5);
  canvas(-85.1, 244.75, 126.66, 5.36, 2);
}
