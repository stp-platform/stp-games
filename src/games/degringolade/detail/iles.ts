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
    // The shared instanced fittings carry the bikes, tables, lamps,
    // posts and barriers. Keep the continuous curbside runs here.
    pavement([add, road], [
      ['stall', 1, 24, 69, 2.1, 7.34, 2.03],
      ['stall', 1, 165, 203, 2.1, 7.36, 2.01],
      ['bin', -1, 421, 421, 1, 1.46], ['stall', 1, 416, 466, 2.1, 7.26, 2.01],
      ['cross', 1, 712, 727, 1.77, 3.31], ['cross', -1, 1150, 1187, 1.83, 1.18],
      ['stall', 1, 1333, 1372, 2.06, 5.19, 2.01], ['bin', 1, 1349, 1409, 30, 1.24],
      ['cross', -1, 1542, 1603, 1.73, 1.27], ['cross', -1, 1630, 1665, 1.73, 1.23],
      ['stall', 1, 1814, 1864, 2.06, 6.33, 2.01],
    ], [
      [18, 136, 1, 2.73, 0x66696b, 1.55], [158, 264, 1, 2.7, 0x66696b, 1.55],
      [290, 448, 1, 2.63, 0x66696b, 1.55], [637, 824, 1, 2.28, 0x9c5758, 1.47],
      [1817, 2053, 1, 2.53, 0x64696b, 1.58],
    ]);
  },
  sites: [...base.sites.map((mark, i): Sites['sites'][number] => ({
    ...mark,
    // Keep the view to the towers open across the full loop. On the
    // distant eastern approach the smaller model carries the louvres.
    spans: i === 0 ? [[0, 2644]] : mark.spans,
    detailedTo: i === 0 ? 185 : i === 3 ? 232 : mark.detailedTo,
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
