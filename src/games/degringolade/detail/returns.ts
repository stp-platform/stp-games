import type { Point } from '../parts/streets/layout';
import type { Sites } from '../parts/streets/part';
import { facade } from './relief';

// Short, manually joined frontages on Lepic, Drevet and the Invalides
// approaches. The survey splits these walls across several parcel edges.
// Their approximate divisions must not be recorded as measured elevations.
type Frontage = [left: Point, right: Point, levels: number[], bays: number, trim: number, shops: number[],
  door: number, rails: number[][], chimneys: number, mansard?: boolean];

export function returns([add, road]: Parameters<NonNullable<Sites['banks']>>, fronts: Frontage[]) {
  for (const [a, b, levels, count, trim, shops, door, rails, chimneys, mansard] of fronts) {
    const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2;
    // Follow the grade beside this opening, especially on the descent to Berthe.
    let y = 0, nearest = Infinity;
    for (let i = 1; i < road.length; i++) {
      const [u, v, , foot] = road[i - 1], [p, q, , top] = road[i];
      const dx = p - u, dz = q - v;
      const t = Math.min(1, Math.max(0, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz)));
      const d = (u + dx * t - x) ** 2 + (v + dz * t - z) ** 2;
      if (d < nearest) {
        y = foot + (top - foot) * t;
        nearest = d;
      }
    }
    const height = mansard ? 19.5 : levels.at(-1)!;
    const wall = { rings: [[b, a]], wall: 0xd5c9b5, roof: 0x525866, height, rise: height - levels.at(-1)!,
      floors: levels.length - 1, ordinary: false };
    const bays = Array(count).fill(1), widths = Array(count).fill(1.31);
    add([x, z], site => {
      if (site.detail) facade(site, wall, y, [0, bays, widths, levels, 'f'.repeat(count), rails, shops,
        door, (mansard ? 'b' : '-').repeat(count), trim | 8, chimneys]);
    });
  }
}
