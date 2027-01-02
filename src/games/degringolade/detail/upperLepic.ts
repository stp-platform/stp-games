import { dim, hex } from '../../../cities/mason';
import { frame, row } from '../parts/streets/architecture';
import type { Sites } from '../parts/streets/part';
import type { Tools } from './tools';

const navy = hex(0x162844), soot = hex(0x222526), pine = hex(0x384623);
type Banks = Parameters<NonNullable<Sites['banks']>>;

export function lepic(add: Banks[0], road: Banks[1], foot: Tools['foot'], placement: Tools['placement']) {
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
