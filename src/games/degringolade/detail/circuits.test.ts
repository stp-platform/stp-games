import { expect, it } from 'vitest';
import { Mason } from '../../../cities/mason';
import type { Site } from '../../../cities/street';
import { MODEL_FLOATS } from '../../../gl3d/scene';
import { assemble, unpack, type Point, type Sections } from '../parts/streets/layout';
import { street } from '../parts/streets/street';
import { section } from '../testStreets';
import { lights, terrace } from './iles/montebello';
import { detail } from './load';
import { decorate, splitParcel, type Elevations } from './stone';

const drawings = import.meta.glob<Elevations>('./data/*.ts', { import: 'default' });

for (const id of ['iles', 'montmartre', 'invalides'] as const) {
  it(`fits every private ${id} drawing to a distinct shipped wall`, async () => {
    const blocks = id === 'montmartre' ? [0, 1, 2] : [0, 1];
    const sections = await Promise.all(blocks.map(i => section('paris-' + id + '-' + i)));
    const { houses } = unpack(assemble(sections as Sections));
    const { rows } = await drawings['./data/' + id + '.ts']();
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

it('keeps the Bourbon cornices in step across the near and distant quays', async () => {
  const { roofs, rows, horizon } = await drawings['./data/iles.ts']();
  for (const [index, x, z] of [[119, 441.6, 147], [120, 436.3, 144.4], [121, 431.5, 141.9]]) {
    const [height, rise] = roofs![index];
    const face = rows[index]!.find(f => f[9] & 524288)!;
    expect(height - rise).toBeCloseTo(face[3].at(-1)!, 2);
    expect(horizon!.find(([a, b]) => a === x && b === z)?.[5]).toBe(height);
  }
});

it('keeps both terraces north of Grenelle and the three glazed projections below the apartments', async () => {
  const sections = await Promise.all([0, 1].map(i => section('paris-invalides-' + i)));
  const { houses } = unpack(assemble(sections as Sections));
  const sites = await detail('invalides', { objects: [], sites: [] });
  for (const index of [104, 105, 107]) {
    for (const tier of [0, 1, 2, 3] as const) {
      const m = new Mason();
      expect(sites.envelope!({ m, detail: tier } as Site, index, houses[index], 0, 0)).toBe(true);
      const { vertices } = m.model();
      let top = -Infinity;
      for (let i = 1; i < vertices.length; i += MODEL_FLOATS) top = Math.max(top, vertices[i]);
      expect(top).toBeCloseTo(3.51, 2);
    }
  }
  const { objects, horizon } = await drawings['./data/invalides.ts']();
  const tables = objects!.filter(([x,z,k]) => k === 19 && x < -160 && x > -200 && z > 22 && z < 82);
  expect(tables.some(([x]) => x < -185)).toBe(true);
  expect(tables.some(([x]) => x > -175)).toBe(true);
  expect(tables.every(([,z]) => z < 44)).toBe(true);
  for (const [x,z] of [[-192.6,25.5],[-171.8,38.2],[-154.4,40.6]])
    expect(horizon!.find(([u,v]) => u === x && v === z)?.[5]).toBe(3.5);
});

it('joins both roofs and the six brick bays round the Lepic bend', async () => {
  const sections = await Promise.all([0, 1, 2].map(i => section('paris-montmartre-' + i)));
  const { houses } = unpack(assemble(sections as Sections));
  const sites = await detail('montmartre', { objects: [], sites: [] });
  const brick = houses[90], stone = houses[91];
  expect(brick.rings[0][15]).toEqual(stone.rings[0][12]);
  expect(brick.rings[0][15][0]).toBeCloseTo(-28.632, 2);
  const { horizon } = await drawings['./data/montmartre.ts']();
  const far = horizon!.filter(([x,z]) => x > -26 && x < -11 && z < -214 && z > -216);
  for (const [index, bays] of [[90, 6], [91, 5]]) {
    for (const tier of [0, 1, 2, 3] as const) {
      const m = new Mason();
      expect(sites.envelope!({ m, detail: tier } as Site, index, houses[index], 15, -2)).toBe(true);
      const { vertices } = m.model();
      let top = -Infinity, panes = 0;
      for (let i = 0; i < vertices.length; i += MODEL_FLOATS) {
        const y = vertices[i + 1];
        top = Math.max(top, y);
        // The jambs and sash meet the glass at the same level. Count
        // full-width panes, each with a 1.91 m vertical return.
        const j = i + MODEL_FLOATS;
        if (Math.abs(y - 23.175) > .001 || vertices[j + 1] !== y) continue;
        const width = Math.hypot(vertices[j] - vertices[i], vertices[j + 2] - vertices[i + 2]);
        if (Math.abs(width - (index === 90 ? 1.22 : 1.31)) > .001) continue;
        expect(vertices[j + MODEL_FLOATS + 1] - y).toBeCloseTo(1.91, 3);
        panes++;
      }
      expect(top).toBeCloseTo(35.56, 2);
      expect(panes).toBe(tier >= 2 ? bays : 0);
    }
  }
  expect(far.filter(([, , , , base, h]) => Math.abs(base + h - 35.56) < .1)).toHaveLength(6);
});

it('covers sloping paving joints without shading the whole carriageway twice', () => {
  for (const paving of ['granite', 'small']) for (const detail of [1, 2, 3] as const) {
    for (const length of [.01, 10]) {
      const m = new Mason();
      const width = 6.41, start = -3.2, end = width + start;
      // A 10% grade, a short final strip and a joint beside a district boundary.
      street({ m, detail, room: () => 9 } as Site, [0, 0, width, 0, -start],
        [length, 0, width, length / 10, -start], [12, 0, width, 1.2, -start],
        false, 0, false, [[0, 0], [0, 0]], paving);
      const { vertices, indices } = m.model();
      const spans: number[][] = [];
      let area = 0, paint = 0;
      for (let i = 0; i < indices.length; i += 3) {
        const corners = [indices[i], indices[i + 1], indices[i + 2]].map(k => k * MODEL_FLOATS);
        const x = corners.map(k => vertices[k]), z = corners.map(k => vertices[k + 2]);
        if (Math.max(...z) <= start + .0001 || Math.min(...z) >= end - .0001) continue;
        const height = corners.map((k, j) => vertices[k + 1] - x[j] / 10);
        expect(Math.min(...height)).toBeGreaterThan(-.0001);
        // A two-lane link carries one painted dash above the paving. Check
        // its exact span and slope independently of the bed it overlaps.
        const centre = (start + end) / 2;
        if (z.every(d => Math.abs(Math.abs(d - centre) - .062) < .0001)) {
          for (const h of height) expect(h).toBeCloseTo(.013, 5);
          expect(Math.min(...x)).toBeCloseTo(length / 2, 5);
          expect(Math.max(...x)).toBeCloseTo(Math.min(length, length / 2 + 2.8), 5);
          paint++;
          continue;
        }
        expect(Math.max(...height)).toBeLessThan(.004);
        area += Math.abs((x[1] - x[0]) * (z[2] - z[0]) - (z[1] - z[0]) * (x[2] - x[0])) / 2;
        spans.push([Math.min(...x), Math.max(...x), Math.min(...z), Math.max(...z)]);
      }
      expect(paint).toBe(2);
      expect(area).toBeGreaterThanOrEqual(.999 * length * width);
      expect(area).toBeLessThan(1.09 * length * width);
      for (const s of [0, length / 3 - .002, length / 2, length - .001]) {
        for (const side of [-3.19, 0, 3.195, 3.205])
          expect(spans.some(([a, b, l, r]) => a <= s && s <= b && l <= side && side <= r)).toBe(true);
      }
    }
  }
});

it('leaves the cobbled start of Lepic clear between the two branches of the fork', async () => {
  const sections = await Promise.all([0, 1, 2].map(i => section('paris-montmartre-' + i)));
  const { road } = unpack(assemble(sections as Sections));
  const sites = await detail('montmartre', { objects: [], sites: [] });
  const [x, z, , , left] = road[0], dx = road[1][0] - x, dz = road[1][1] - z;
  const length = Math.hypot(dx, dz);
  let arms = 0;
  sites.banks!(([a, b], draw) => {
    if (a !== x || b !== z || !('kind' in draw) || draw.kind !== 'junction') return;
    arms++;
    for (const tier of [0, 1, 2, 3] as const) {
      const m = new Mason();
      draw({ m, detail: tier } as Site);
      const { vertices } = m.model();
      let nearest = Infinity, farthest = 0;
      for (let i = 0; i < vertices.length; i += MODEL_FLOATS) {
        const u = vertices[i] - x, v = vertices[i + 2] - z;
        nearest = Math.min(nearest, (dz * u - dx * v) / length);
        farthest = Math.max(farthest, Math.hypot(u, v));
      }
      // Permit the bedding to overlap the kerb by a few centimetres.
      expect(nearest).toBeGreaterThan(left - .12);
      expect(nearest).toBeLessThan(left + .5);
      expect(farthest).toBeGreaterThan(58);
    }
  }, road);
  expect(arms).toBe(2);
});

it('removes the hidden ground floor behind the Lepic cafe and keeps the same upper walls', async () => {
  const sections = await Promise.all([0, 1, 2].map(i => section('paris-montmartre-' + i)));
  const { houses } = unpack(assemble(sections as Sections));
  const survey = await drawings['./data/montmartre.ts']();
  const base = { objects: [], sites: [] };
  const plain = decorate(survey, base);
  const fitted = await detail('montmartre', base);
  const draw = (sites: typeof plain) => {
    const m = new Mason();
    sites.house!({ m, detail: 3 } as Site, 1, houses[1], 0, new Map(), -1);
    const { vertices } = m.model(), upper: number[] = [];
    for (let i = 0; i < vertices.length; i += MODEL_FLOATS) {
      if (vertices[i + 1] > 3.8) upper.push(vertices[i], vertices[i + 1], vertices[i + 2]);
    }
    return { upper, triangles: m.triangles };
  };
  const before = draw(plain), after = draw(fitted);
  expect(after.triangles).toBeLessThan(before.triangles);
  expect(after.upper.length).toBeGreaterThan(0);
  expect(after.upper).toEqual(before.upper);
});

it('steps the upper floors back from the shop row on rue Lepic at every level of detail', async () => {
  const sections = await Promise.all([0, 1, 2].map(i => section('paris-montmartre-' + i)));
  const { houses } = unpack(assemble(sections as Sections));
  const { rows, setbacks, horizon } = await drawings['./data/montmartre.ts']();
  const b = houses[71], ring = b.rings[0];
  const [rear, shops] = splitParcel(b, setbacks![71]);
  expect(shops.height).toBe(6.82);
  expect(rear.height).toBe(b.height);
  expect(shops.rings[0].slice(0, 3)).toEqual(ring.slice(0, 3));
  expect(shops.rings[0].slice(3).reverse()).toEqual(rear.rings[0].slice(0, 3));
  for (let i = 0; i <= 2; i++) {
    const [x, z] = rear.rings[0][i];
    expect(x).toBeLessThan(ring[i][0]);
    expect(Math.hypot(x - ring[i][0], z - ring[i][1])).toBeCloseTo(5.8);
  }
  for (const f of rows[71]!.slice(0, 2)) expect(f[3].at(-1)).toEqual(shops.height);
  // A continuation of the old full-height street wall would fill in the setback.
  for (const [x, z] of rear.rings[0].slice(0, 3)) {
    expect(horizon!.some(([a, c]) => Math.hypot(a - x, c - z) < .1)).toBe(true);
  }
  const [x, z] = ring[1];
  expect(horizon!.some(([a, c, , , , height]) => height > 25 && Math.hypot(a - x, c - z) < .1)).toBe(false);
});

it('pairs the La Tour-Maubourg gates and wraps the Grenelle mansard around the corner', async () => {
  const { rows } = await drawings['./data/invalides.ts']();
  const gates = rows.flatMap(r => r?.filter(f => f[9] & 1048576) ?? []);
  expect(gates).toHaveLength(1);
  const [, , openings, , heads, , , door] = gates[0];
  expect(heads.slice(door, door + 3)).toBe('bfb');
  expect(openings[door + 1]).toBeLessThan(openings[door]);
  expect(openings[door + 2]).toBe(openings[door]);
  for (const edge of [0, 6]) {
    const face = rows[3]!.find(f => f[0] === edge)!;
    expect(face[3]).toHaveLength(3);
    expect(face[8]).toMatch(/^b+$/);
  }
});

it('keeps the simplified fork returns away from recorded elevations and the two nearest corners', async () => {
  const sections = await Promise.all([0, 1, 2].map(i => section('paris-montmartre-' + i)));
  const { houses } = unpack(assemble(sections as Sections));
  const { rows } = await drawings['./data/montmartre.ts']();
  const sites = await detail('montmartre', { objects: [], sites: [] });
  const fork = [2, 3, 4, 5, 11, 56, 57, 59];
  for (const i of [...fork, 1, 10]) {
    const m = new Mason();
    const special = sites.envelope!({ m, detail: 3 } as Site, i, houses[i], 0, 0);
    expect(special).toBe(fork.includes(i));
    if (!special) continue;
    // Neither a measured wall nor a specific run of shops may go through the distant grid.
    expect(rows[i]!.every(f => !(f[9] & 4) && !f[6].length)).toBe(true);
    const mesh = m.model();
    expect(mesh.indices.length).toBeGreaterThan(0);
    expect(mesh.indices.length / 3).toBeLessThan(500);
  }
});

it('leaves the modern theatre and the plain Fabert block as envelopes', async () => {
  const hill = await drawings['./data/montmartre.ts']();
  const square = await drawings['./data/invalides.ts']();
  expect(hill.rows[243]).toBeNull();
  expect(square.rows[167]).toBeNull();
});

it('keeps the relief of surveyed walls and shops when simplifying the courtyards of Montmartre', async () => {
  const { rows } = await drawings['./data/montmartre.ts']();
  const screened = rows.flatMap(row => row?.filter(f => f[9] & 2097152) ?? []);
  expect(screened.length).toBeGreaterThan(0);
  for (const f of screened) {
    expect(f[9] & 8).toBe(8); // still follows the street elevation
    expect(f[9] & 4).toBe(0);
    expect(f[6]).toHaveLength(0);
    expect(f[11]).toBeUndefined();
  }
});

it('joins the Montmartre courtyard to its foundation and cap with one layer of glazing', () => {
  const house = { rings: [[[0, 0], [6, 0], [6, 5], [0, 5]] as Point[]],
    height: 12, rise: 2, floors: 3, ordinary: true, wall: 0xe2dabc, roof: 0x545554 };
  function draw(flags: number, compact: boolean) {
    const study = decorate({ version: 1, id: compact ? 'montmartre' : 'control',
      rows: [[[0, [1, 1], [1.4, 1.4], [0, 4, 7, 10], 'ff', [], [], -1, '--', flags, 0]]],
    }, { objects: [], sites: [] });
    const m = new Mason();
    study.house!({ m, detail: 3 } as Site, 0, house, 2, new Map(), -1);
    return m.model();
  }
  for (const flag of [0, 2097152 | 8]) {
    const { vertices, indices } = draw(flag, true);
    expect(indices.length).toBeLessThan(draw(flag, false).indices.length);
    const heights: number[] = [];
    for (let i = 0; i < vertices.length; i += MODEL_FLOATS) {
      expect(vertices[i + 2]).toBeGreaterThanOrEqual(-.001);
      if (Math.hypot(vertices[i + 2], vertices[i]) < .001) heights.push(vertices[i + 1]);
    }
    expect(heights).toEqual(expect.arrayContaining([2, 12, 14]));
    expect(Math.min(...heights)).toBeCloseTo(-1.1);
  }
  for (const flag of [4, 8, 12]) {
    const plain = draw(flag, false), compact = draw(flag, true);
    expect(new Uint8Array(compact.vertices.buffer)).toEqual(new Uint8Array(plain.vertices.buffer));
    expect(compact.indices).toEqual(plain.indices);
  }
});

it('anchors the Drevet and Abbesses trim at the exact frontage used to sample the slope', async () => {
  const sections = await Promise.all([0, 1, 2].map(i => section('paris-montmartre-' + i)));
  const { houses } = unpack(assemble(sections as Sections));
  const study = await detail('montmartre', { objects: [], sites: [] });
  const anchors = houses.map((b, i) => study.frontage?.(i, b));
  for (const [x, z] of [[424.6985, 12.1885], [170.579, 107.3095]]) {
    const near = ([a, c]: Point) => Math.hypot(a - x, c - z) < .005;
    expect(anchors.filter(point => point && near(point))).toHaveLength(1);
    expect(study.sites.filter(mark => near(mark.at))).toHaveLength(1);
  }
});

function distance([x, z]: Point, [u, v]: Point, [p, q]: Point) {
  const dx = p - u, dz = q - v;
  const t = Math.min(1, Math.max(0, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - u - t * dx, z - v - t * dz);
}

it('aligns the Montebello sunshades and door lights with their surveyed openings', async () => {
  const sections = await Promise.all([0, 1].map(i => section('paris-iles-' + i)));
  const { road, houses } = unpack(assemble(sections as Sections));
  const { rows } = await drawings['./data/iles.ts']();
  const sites = await detail('iles', { objects: [], sites: [] });
  const points = new Map<typeof lights, Point>();
  sites.banks!((p, draw) => points.set(draw, p), road);
  for (const [draw, count, door] of [[terrace, 5, -1], [lights, 1, 0]] as const) {
    const point = points.get(draw)!;
    expect(point).toBeDefined();
    const faces = rows.flatMap((row, i) => (row ?? []).filter(([edge]) => {
      const ring = houses[i].rings[0];
      return distance(point, ring[edge], ring[(edge + 1) % ring.length]) < .1;
    }));
    expect(faces).toHaveLength(1);
    expect(faces[0][6]).toHaveLength(count);
    expect(faces[0][7]).toBe(door);
  }
});

for (const id of ['montmartre', 'invalides'] as const) {
  it(`keeps the local ${id} entrances on mapped walls without an existing elevation`, async () => {
    const blocks = id === 'montmartre' ? [0, 1, 2] : [0, 1];
    const sections = await Promise.all(blocks.map(i => section('paris-' + id + '-' + i)));
    const { road, houses } = unpack(assemble(sections as Sections));
    const { rows } = await drawings['./data/' + id + '.ts']();
    const parcels = houses.filter((_, i) => rows[i] === null).map(b => b.rings[0]);
    const additions = await detail(id, { objects: [], sites: [] });
    const points: Point[] = [];
    additions.banks!((point, draw) => {
      if (!('kind' in draw)) points.push(point);
    }, road);
    expect(points).toHaveLength(id === 'montmartre' ? 7 : 19);
    for (const point of points) {
      // The coarsest survey is stored to the nearest decimetre.
      const gap = Math.min(...parcels.flatMap(ring =>
        ring.map((a, i) => distance(point, a, ring[(i + 1) % ring.length]))));
      expect(gap, point.join(', ')).toBeLessThan(.1);
    }
  });
}

for (const [id, count] of [['iles', 45], ['montmartre', 79], ['invalides', 11]] as const) {
  it(`keeps the ${id} shopfronts on their walls and all fixtures off the roadway`, async () => {
    const blocks = id === 'montmartre' ? [0, 1, 2] : [0, 1];
    const sections = await Promise.all(blocks.map(i => section('paris-' + id + '-' + i)));
    const { road, houses } = unpack(assemble(sections as Sections));
    const { rows, objects, horizon, colours } = await drawings['./data/' + id + '.ts']();
    expect(colours).toHaveLength(houses.length);
    expect(horizon?.length).toBeGreaterThan(300);
    const sites = await detail(id, { objects: [], sites: [] });
    const shops: Point[] = [], street: Point[] = [];
    let kerbs = 0, junctions = 0;
    sites.banks!((point, draw) => {
      if (!('kind' in draw)) return;
      expect(point.every(Number.isFinite)).toBe(true);
      if (draw.kind === 'shop') shops.push(point);
      else if (draw.kind === 'furniture') street.push(point);
      else if (draw.kind === 'kerb') kerbs++;
      else if (draw.kind === 'junction') junctions++;
      else throw new Error('Unknown placement');
    }, road);
    expect(shops).toHaveLength(count);
    expect(junctions).toBeGreaterThan(20);
    expect(kerbs).toBeGreaterThan(200);
    expect(street.length).toBeGreaterThan(0);
    expect(objects!.length).toBeGreaterThan(20);
    for (const [x, z] of objects!) street.push([x, z]);
    for (const point of shops) {
      const gap = Math.min(...rows.flatMap((row, i) => (row ?? []).map(([edge]) => {
        const ring = houses[i].rings[0];
        return distance(point, ring[edge], ring[(edge + 1) % ring.length]);
      })));
      expect(gap, point.join(', ')).toBeLessThan(.1);
    }
    for (const point of street) {
      let gap = Infinity;
      for (let i = 1; i < road.length; i++) {
        const [x, z, w, , left] = road[i - 1], [u, v] = road[i];
        const half = (point[1] - z) * (u - x) < (point[0] - x) * (v - z) ? left : w - left;
        gap = Math.min(gap, distance(point, [x, z], [u, v]) - half);
      }
      expect(gap, point.join(', ')).toBeGreaterThan(0);
    }
  });
}

it('opens both halves of the Bourbon corner towards Pont Marie and keeps Anjou plain', async () => {
  const { rows, bases } = await drawings['./data/iles.ts']();
  const corner = rows[118]!.filter(([i]) => i < 2);
  expect(corner).toHaveLength(2);
  for (const face of corner) {
    expect(face[9] & 8).toBe(8);
    expect(face[2][0]).toBeGreaterThan(1);
    expect(face[3]).toHaveLength(5);
    expect(face[6].length).toBeGreaterThan(0);
  }
  expect(rows[112]).toBeNull();
  expect(bases![112][0]).toBe(3.25);
});

it('carries the exposed upper floors above both low cafes at Pont Saint-Michel through every detail level', async () => {
  const sections = await Promise.all([0, 1].map(i => section('paris-iles-' + i)));
  const { road } = unpack(assemble(sections as Sections));
  const sites = await detail('iles', { objects: [], sites: [] });
  const found: Point[] = [];
  sites.banks!((p, draw) => {
    if ('kind' in draw) return;
    const quay = p[0] === -438 && p[1] === 30.5;
    if (!quay && (p[0] !== -415 || p[1] !== -61.3)) return;
    found.push(p);
    let coarse = 0;
    for (const tier of [0, 1, 2, 3] as const) {
      const m = new Mason();
      draw({ m, detail: tier } as Site);
      const { vertices } = m.model();
      const heights: number[] = [];
      for (let i = 1; i < vertices.length; i += MODEL_FLOATS) heights.push(vertices[i]);
      expect(Math.max(...heights)).toBeGreaterThan(26);
      expect(Math.min(...heights)).toBeGreaterThan(quay ? 11 : 6);
      if (!tier) coarse = m.triangles;
      if (tier >= 2) expect(m.triangles).toBeGreaterThan(coarse);
    }
  }, road);
  expect(found).toHaveLength(2);
});

it('continues the Invalides bridge towards the glass dome across the north quay', async () => {
  const sections = await Promise.all([0, 1].map(i => section('paris-invalides-' + i)));
  const { road } = unpack(assemble(sections as Sections));
  const sites = await detail('invalides', { objects: [], sites: [] });
  const found: Point[] = [];
  sites.banks!((p, draw) => {
    if (p[0] !== -152.2 || p[1] !== -465.2) return;
    found.push(p);
    for (const tier of [0, 1, 2, 3] as const) {
      const m = new Mason();
      draw({ m, detail: tier } as Site);
      const { vertices } = m.model();
      let apex = false, deck = false;
      for (let i = 0; i < vertices.length; i += MODEL_FLOATS) {
        const x = vertices[i], y = vertices[i + 1], z = vertices[i + 2];
        if (Math.hypot(x - 2.35, z + 853.3) < .01 && Math.abs(y - 50) < .01) apex = true;
        if (Math.abs(x + 160) < 17 && z < -730 && Math.abs(y) < .2) deck = true;
      }
      expect(apex && deck).toBe(true);
    }
  }, road);
  expect(found).toHaveLength(1);
});

it('plants the four lower Tournelle plane trees below the retaining wall', async () => {
  const sites = await detail('iles', { objects: [], sites: [] });
  for (const p of [[226.8, 364.4], [220.6, 360.8], [198.6, 351.2], [192.2, 348.2]] as Point[]) {
    expect(sites.footing?.(p, 0)).toBe(2.1);
  }
  expect(sites.footing?.([269, 394.6], 1)).toBeUndefined();
  expect(sites.footing?.([224, 377], 0)).toBeUndefined();
});

it('keeps the measured view across the Seine to Notre-Dame clear of skyline walls', async () => {
  const { horizon } = await drawings['./data/iles.ts']();
  // Montebello, station 514 in studies.mjs. A houseboat extruded from
  // the upper quay once hid the whole transept behind a five-storey wall.
  const x = -164.475, z = 175.88, eye = 7.9;
  const dx = -78 - x, dz = 81 - z;
  const blockers = horizon!.filter(([a, b, c, d, base, height]) => {
    const u = c - a, v = d - b;
    const det = dx * v - dz * u;
    if (Math.abs(det) < 1e-8) return false;
    const along = ((a - x) * v - (b - z) * u) / det;
    const across = ((a - x) * dz - (b - z) * dx) / det;
    const y = eye + (38 - eye) * along;
    return along > 0 && along < 1 && across >= 0 && across <= 1 && y >= base && y <= base + height;
  });
  expect(blockers).toEqual([]);
});
