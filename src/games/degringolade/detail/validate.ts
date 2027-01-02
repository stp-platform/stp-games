import type { Building } from '../parts/streets/layout';
import type { Elevations } from './relief';

const finite = (v: number) => Number.isFinite(v) && Math.abs(v) <= 1e6;
const positive = (v: number) => finite(v) && v >= .001;
const index = (v: number, length: number) => Number.isInteger(v) && v >= 0 && v < length;
const colour = (v: number) => index(v, 0x1000000);
function check(valid: boolean) {
  if (!valid) throw Error('Invalid street section');
}

/** Validate against the original parcels before a single optional face is drawn.
 * Zero width denotes a blind bay. Its span in the wall still has to be positive. */
export function* checkSurvey(data: Elevations, houses: Building[], length: number, expectedSectors = 9) {
  const { rows, horizon, sectors, grids, lap, colours } = data;
  const extended = expectedSectors !== 9;
  check(rows.length === houses.length && colours?.length === rows.length && lap === length && sectors === expectedSectors);
  for (const changes of [grids, data.bases, data.roofs, data.setbacks])
    for (const key of Object.keys(changes ?? {})) check(index(+key, houses.length) && String(+key) === key);
  for (let i = 0; i < rows.length; i++) {
    const ring = houses[i].rings[0];
    const edge = (k: number) => {
      check(index(k, ring.length));
      const [x,z] = ring[k], [a,b] = ring[(k+1) % ring.length];
      check(positive(Math.hypot(a-x,b-z)));
    };
    const grid = grids?.[i];
    if (grid) {
      check(grid.length >= 6 && !(grid.length % 2) && grid.every(finite) &&
        grid[0] > grid[2] && grid[1] >= 2 && index(grid[1], 100));
      for (let j=4; j<grid.length; j+=2) {
        edge(grid[j]);
        check(index(grid[j+1]-1, 100));
      }
    }
    check(rows[i] === null || Array.isArray(rows[i]));
    const palette = colours![i];
    check((palette.length === 4 || extended && palette.length === 5) && palette.every(colour));
    const base = data.bases?.[i], roof = data.roofs?.[i], step = data.setbacks?.[i];
    if (base) check(base.length === 2 && colour(base[1]) && positive(base[0]) && base[0] < houses[i].height);
    if (roof) check(roof.length === 2 && !grid && !step && roof.every(positive) &&
      roof[0] > roof[1] && roof[0] <= houses[i].height);
    if (step) {
      const [start, end, depth, height] = step;
      check(step.length === 4 && index(start, ring.length) && index(end, ring.length - 1) && start <= end &&
        positive(depth) && positive(height) && height < houses[i].height);
      check(positive(Math.hypot(ring[start][0] - ring[end+1][0], ring[start][1] - ring[end+1][1])));
    }
    for (const [wall,bays,widths,levels,heads,balconies,shop,door,dormers,flags,stacks,fronts] of rows[i] ?? []) {
      edge(wall);
      // The private survey encodes paired gates in bit 20 and screened
      // courtyards in bit 21. Check the bit mask separately from lengths.
      check(extended ? index(flags, 2 ** 22) : finite(flags));
      const n = bays.length;
      check(n > 0 && bays.every(positive) && shop.every(positive) &&
        widths.length === n && widths.every(finite) && heads.length === n && dormers.length === n &&
        levels.length >= 2 && levels.every((v,j) => finite(v) && (!j || v > levels[j-1])) &&
        index(door+1,(extended && shop.length ? shop.length : n)+1) && index(stacks, 100) &&
        (!fronts || fronts.length === shop.length && fronts.every(f => f.length === 2 && f.every(colour))));
      for (const [j,a,b] of balconies) check(index(j,levels.length) && index(a,n) && index(b,n) && a<=b);
    }
    yield;
  }
  const line = (w: number[]) => w.every(finite) && positive(Math.hypot(w[0]-w[2],w[1]-w[3]));
  for (const w of data.exits ?? [])
    check((w.length === 6 || extended && w.length === 7) && line(w) && positive(w[4]) && positive(w[5]));
  for (const w of data.stairs ?? []) check(w.length === 6 && line(w) && positive(w[4]));
  for (const point of data.garden ?? []) check(point.length === 2 && point.every(finite));
  for (const item of data.objects ?? []) check(item.length === 4 && item.every(finite));
  for (const ring of [...data.islands ?? [], ...data.hedges ?? [], ...data.fences ?? []]) {
    check(ring.length > 1 && ring.every(p => p.length === 2 && p.every(finite)));
  }
  check(!!horizon?.length);
  for (const w of horizon!) {
    check(w.length === 8 && line(w) && positive(w[5]) && index(w[6],256) && index(w[7]-1,2 ** expectedSectors - 1));
    yield;
  }
}
