import type { Sites } from '../parts/streets/part';
import { cathedral, chevet } from './iles/cathedral';
import { lights, terrace } from './iles/montebello';
import { palace, theatre, townHall } from './iles/quays';
import { boxes, hospital, tournelle } from './iles/river';
import { fronts } from './ilesShops';
import { shops } from './shops';
import { pavement, treeBed } from './pavement';

export default (base: Sites): Sites => ({
  ...base,
  furniture: treeBed,
  banks(add, road) {
    base.banks?.(add, road);
    shops([add, road], fronts);
    add([333.02, 395.75], tournelle);
    add([253.81, -80.27], boxes);
    add([-78.9, 245.95], terrace);
    add([-170.45, 179.6], lights);
    pavement([add, road], [
      // Tournelle. The cycle lane is against the river. Leave the
      // gaps between the plane trees through which the spire appears.
      ['post', -1, 8, 65, 3.14, 1.9], ['cycle', -1, 33, 37, 2, 2.65],
      ['tree', 1, 26, 80, 13.4, 5.6, 10], ['stall', 1, 24, 69, 2.1, 7.34, 2.03],
      ['post', -1, 143, 191, 2.5, .72], ['cycle', -1, 158, 162, 2, 1.48],
      ['lamp', -1, 149, 186, 32, .84, 5.9], ['stall', 1, 165, 203, 2.1, 7.36, 2.01],
      ['cycle', -1, 293, 299, 2, 2.65], ['post', -1, 298, 337, 3.8, .83],
      // Montebello to Saint-Michel. Café tables behind the line of posts.
      ['tables', -1, 319, 328, 2.14, 4.22], ['tables', -1, 381, 390, 2.06, 3.56],
      ['post', -1, 402, 437, 2.74, .69], ['bin', -1, 421, 421, 1, 1.46],
      ['tables', -1, 469, 478, 2.02, 1.63], ['cycle', -1, 512, 516, 2, .97],
      ['stall', 1, 416, 466, 2.1, 7.26, 2.01], ['lamp', 1, 501, 582, 31, 3.46, 6.21],
      ['post', -1, 615, 638, 2.9, .72], ['lamp', 1, 694, 806, 26, 3.08, 5.77],
      ['tables', -1, 761, 777, 2.15, 3.12], ['cycle', -1, 795, 801, 2, 1.95],
      ['cross', 1, 712, 727, 1.77, 3.31], ['lamp', -1, 877, 922, 26, 1.79, 5.16],
      // Palais, Horloge and the gap at the Pont au Change.
      ['rail', -1, 972, 1018, 2.38, 2.4], ['rail', -1, 1034, 1073, 2.38, 2.42],
      ['post', 1, 1035, 1098, 3.1, 1.06], ['cross', -1, 1150, 1187, 1.83, 1.18],
      // Gesvres, place de l’Hôtel-de-Ville and the booksellers.
      ['stall', 1, 1333, 1372, 2.06, 5.19, 2.01], ['bin', 1, 1349, 1409, 30, 1.24],
      ['cross', -1, 1542, 1603, 1.73, 1.27], ['post', 1, 1588, 1622, 2.93, 1.04],
      ['cross', -1, 1630, 1665, 1.73, 1.23], ['cycle', -1, 1649, 1655, 2, 2.4],
      ['stall', 1, 1814, 1864, 2.06, 6.33, 2.01], ['tables', -1, 1858, 1868, 2.08, 3.48],
      ['lamp', 1, 2045, 2092, 24, 1.42, 5.52], ['cycle', 1, 2081, 2085, 2, 2.57],
      // Rue des Deux-Ponts. Narrow dark posts on the even side.
      ['post', -1, 2322, 2377, 2.31, .51], ['post', -1, 2391, 2460, 2.31, .52],
      ['post', 1, 2407, 2420, 2.82, .48], ['cycle', 1, 2444, 2448, 2, 1.05],
    ], [
      [18, 136, 1, 2.73, 0x66696b, 1.55], [158, 264, 1, 2.7, 0x66696b, 1.55],
      [290, 448, 1, 2.63, 0x66696b, 1.55], [637, 824, 1, 2.28, 0x9c5758, 1.47],
      [1817, 2053, 1, 2.53, 0x64696b, 1.58],
    ]);
  },
  sites: [...base.sites.map((mark, i): Sites['sites'][number] => ({
    ...mark,
    detailedTo: i === 3 ? 232 : mark.detailedTo,
    draw(site, y, parts, rings, fronts) {
      if (site.detail > 1 && i === 0) return cathedral(site, y, parts, rings, fronts);
      if (site.detail > 1 && i === 2) return townHall(site, y);
      mark.draw(site, y, parts, rings, fronts);
      if (i === 0) chevet(site, y, parts);
      if (site.detail > 1 && i === 1) palace(site, y);
      if (site.detail > 1 && i === 3) hospital(site, y);
    },
  })), { at: [-203.46, -365.83], reach: 148, draw: theatre }],
});
