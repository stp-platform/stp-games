import { expect, it } from 'vitest';
import { assemble, unpack, type Sections } from '../parts/streets/layout';
import { section } from '../testStreets';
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

