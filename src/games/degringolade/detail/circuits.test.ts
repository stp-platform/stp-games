import { expect, it } from 'vitest';
import { assemble, unpack, type Point, type Sections } from '../parts/streets/layout';
import { section } from '../testStreets';
import { detail } from './load';
import type { Elevations } from './stone';

const drawings = import.meta.glob<Elevations>('./data/*.json', { import: 'default' });

for (const id of ['iles', 'montmartre', 'invalides'] as const) {
  it(`fits every private ${id} drawing to a distinct shipped wall`, async () => {
    const blocks = id === 'montmartre' ? [0, 1, 2] : [0, 1];
    const sections = await Promise.all(blocks.map(i => section('paris-' + id + '-' + i)));
    const { houses } = unpack(assemble(sections as Sections));
    const { rows } = await drawings['./data/' + id + '.json']();
    expect(rows).toHaveLength(houses.length);
    rows.forEach((faces, index) => {
      if (!faces) return;
      const edges = new Set<number>();
      for (const [edge, bays, openings, levels, heads, , , , dormers] of faces) {
        expect(edge).toBeGreaterThanOrEqual(0);
        expect(edge).toBeLessThan(houses[index].rings[0].length);
        expect(openings).toHaveLength(bays.length);
        expect(heads).toHaveLength(bays.length);
        expect(dormers).toHaveLength(bays.length);
        expect(levels.every((v, i) => i === 0 ? v === 0 : v > levels[i - 1])).toBe(true);
        edges.add(edge);
      }
      expect(edges.size).toBe(faces.length);
    });
  });
}

function distance([x, z]: Point, [u, v]: Point, [p, q]: Point) {
  const dx = p - u, dz = q - v;
  const t = Math.min(1, Math.max(0, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - u - t * dx, z - v - t * dz);
}

for (const id of ['montmartre', 'invalides'] as const) {
  it(`keeps the local ${id} entrances on mapped walls without an existing elevation`, async () => {
    const blocks = id === 'montmartre' ? [0, 1, 2] : [0, 1];
    const sections = await Promise.all(blocks.map(i => section('paris-' + id + '-' + i)));
    const { road, houses } = unpack(assemble(sections as Sections));
    const { rows } = await drawings['./data/' + id + '.json']();
    const parcels = houses.filter((_, i) => rows[i] === null).map(b => b.rings[0]);
    const additions = await detail(id, { objects: [], sites: [] });
    const points: Point[] = [];
    additions.banks!((point) => points.push(point), road);
    expect(points).toHaveLength(id === 'montmartre' ? 7 : 19);
    for (const point of points) {
      // The coarsest survey is stored to the nearest decimetre.
      const gap = Math.min(...parcels.flatMap(ring =>
        ring.map((a, i) => distance(point, a, ring[(i + 1) % ring.length]))));
      expect(gap, point.join(', ')).toBeLessThan(.1);
    }
  });
}

