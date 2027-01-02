import { dim, hex } from '../../../cities/mason';
import { frame, row } from '../parts/streets/architecture';
import type { Sites } from '../parts/streets/part';
import type { Tools } from './tools';
import { building } from '../parts/streets/building';

const navy = hex(0x162844), soot = hex(0x222526), pine = hex(0x384623);
type Banks = Parameters<NonNullable<Sites['banks']>>;

const plaster = hex(0xd4d0c6), shutters = hex(0xbebeb2);

// T471 and T492, 87 rue Lepic. The street front has four rows above
// a plinth. Its return to the garden is blank, with a thin roof edge.
export const gardenGable: NonNullable<Sites['envelope']> = (site, index, b, y, ground) => {
  if (index !== 123) return false; // OSM way 77937825
  const ring = b.rings[0];
  building(site, { ...b, wall: 0xd4d0c6, fronts: undefined }, y, new Map(), ground);
  for (const [from, to, bays] of [[0, 4, 4], [4, 3, 2], [3, 2, 0]]) {
    const [x, z] = ring[from], [a, c] = ring[to];
    const width = Math.hypot(a - x, c - z);
    const f = frame(site, (x + a) / 2, y, (z + c) / 2, Math.atan2(c - z, a - x) * 180 / Math.PI);
    f.box(shutters, 0, b.height - .07, .07, width, .15, .25, 'fdu');
    if (!bays) continue;
    for (const h of [3.6, 5.84, 8.08, 10.32]) {
      f.box(dim(plaster, .64), 0, h - .81, .053, width, .079, .13, 'f');
      row(bays, width, u => {
        f.box(soot, u, h, .03, .83, 1.56, .06, 'f');
        if (!site.detail) return;
        for (const side of [-1, 1])
          f.box(shutters, u + side * .65, h, .096, .42, 1.58, .069, 'flr');
        if (site.detail > 1)
          f.box(soot, u, h - .46, .213, .94, .055, .06, 'fu');
      });
    }
  }
  return true;
};

export function lepic(add: Banks[0], road: Banks[1], foot: Tools['foot'], placement: Tools['placement']) {
  // T492. The iron garden gate abuts the white end wall. The setback
  // and the exact interval between the two posts are estimated.
  const gate: [number, number] = [215.05, -150.42];
  const ground = foot(gate, road);
  add(gate, placement('furniture', site => {
    const f = frame(site, gate[0], ground, gate[1], 35.4);
    for (const side of [-1, 1]) {
      f.box(plaster, side * 1.19, 1.16, 0, .35, 2.4, .45, 'fulr');
      f.box(shutters, side * 1.19, 2.39, 0, .45, .12, .52, 'fulr');
    }
    for (const h of [.41, 1.98]) f.box(soot, 0, h, 0, 2.07, .074, .069, 'fu');
    row(site.detail > 1 ? 13 : 7, 2.05, u => f.box(soot, u, 1.2, 0, .05, 2.32, .054, 'f'));
  }));

  // V525, left. The tied parasols and the amber lamps can be picked out
  // above the railing even when the tables themselves are out of view.
  for (const [x, z] of [[229.14, -137.97], [235.98, -132.94], [243.08, -127.83]]) {
    const y = foot([x, z], road);
    add([x, z], placement('furniture', ({ m, detail }) => {
      if (detail < 2) return;
      m.base = [x, y, z];
      m.use('wood');
      m.box(soot, [x, y + .73, z], [.053, 1.52, .053]);
      m.use('felt');
      m.turn((_, j) => dim(navy, j % 2 ? 1.42 : 1), m.base,
        [[.38, 1.08], [.17, 1.54], [.25, 2.02], [0, 2.76]], 5);
    }));
  }
  const left = foot([246.62, -127.5], road), right = foot([239.1, -120.91], road);
  add([246.62, -127.5], placement('shop', site => {
    if (site.detail < 2) return;
    const f = frame(site, 246.62, left, -127.5, 35.39);
    f.box(navy, 0, 2.83, .46, 11.21, .32, .42, 'lrfud');
    row(3, 10.86, u => {
      f.box(pine, u, 3.71, .53, 1.01, .24, .32, 'ulrf');
    });
    site.m.use('satin', .76);
    row(7, 10.9, u => f.box(hex(0xffcf79), u, 2.57, .65, .21, .135, .27, 'flrd'));
    site.m.use('matte');
  }));

  // V525, right. Recessed metal shutter below the handrail, creepers
  // at the jambs and the row of bulbs under the next fabric canopy.
  add([239.1, -120.91], placement('shop', site => {
    if (site.detail < 2) return;
    const f = frame(site, 239.1, right, -120.91, -144.28);
    f.box(soot, 0, 1.43, .48, 2.34, 3.31, .17, 'lrf');
    f.box(soot, 0, 3.18, .61, 2.62, .37, .38, 'lrfud');
    for (let i = 0; i < 12; i++)
      f.box(hex(0x42403c), 0, .16 + i * .242, .586, 2.23, .049, .062, 'fd');
    // V525. The low planter projects beyond the shutter, still inside
    // the 1.8 m walk. Keep the near jamb clear of the mapped lamp.
    const trough = hex(0x52524b);
    f.box(trough, -1.97, .41, 1.02, 1.42, .48, .55, 'flru');
    f.box(dim(trough, 1.34), -1.97, .65, 1.02, 1.47, .08, .59, 'flru');
    for (const [u, h, radius] of [[-1.62, .93, .39], [-2.19, 1.16, .51], [-2.58, .87, .32]]) {
      const pos = f.at(u, h, 1.06);
      site.m.use('leaf');
      site.m.turn(j => dim(pine, .88 + .22 * j), pos,
        [[0, -radius], [radius, -.11], [radius * .84, radius * .55], [0, radius]], 5);
    }
    site.m.use('matte');
    for (const k of [-1, 1]) {
      f.box(soot, k * 1.19, 1.55, .67, .103, 3.14, .11, 'lrf');
      for (let j = 0; j < 8; j++) {
        const w = .16 + .1 * Math.cos(j * 2.35 + k);
        f.box(dim(pine, 1 + j % 3 * .2), k * (1.11 + w / 2), 3.19 - j * .17, .81, w, .19, .17, 'lrfd');
      }
    }
  }));
  const awning = foot([250.22, -112.89], road);
  add([250.22, -112.89], placement('shop', site => {
    if (site.detail < 2) return;
    const f = frame(site, 250.22, awning, -112.89, -144.32);
    site.m.use('satin', .79);
    row(6, 7.2, u => f.box(hex(0xffb264), u, 2, 1.28, .112, .121, .14, 'lfrd'));
    site.m.use('matte');
  }));

  // V559. The low, uneven mass under the trees stays inside the
  // triangular island. It follows the first line of mapped trunks.
  const square = foot([292.23, -94.86], road);
  add([293.72, -86.49], placement('furniture', site => {
    if (!site.detail) return;
    const f = frame(site, 293.72, square, -86.49, 60);
    row(9, 17.1, (u, j) => {
      const h = .95 + .41 * Math.sin(j * 1.8);
      f.box(dim(pine, .69 + .15 * (j % 4)), u, h / 2 - .51, .09, 1.94, h + 1.41, 1.32, 'ulrf');
    });
  }));
}
