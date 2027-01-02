import type { Sites } from '../parts/streets/part';
import { cathedral } from './iles/cathedral';
import { lights, terrace } from './iles/montebello';
import { palace, theatre, townHall } from './iles/quays';
import { boxes, hospital, tournelle } from './iles/river';

export default (base: Sites): Sites => ({
  ...base,
  banks(add, road) {
    base.banks?.(add, road);
    add([333.02, 395.75], tournelle);
    add([253.81, -80.27], boxes);
    add([-78.9, 245.95], terrace);
    add([-170.45, 179.6], lights);
  },
  sites: [...base.sites.map((mark, i): Sites['sites'][number] => ({
    ...mark,
    detailedTo: i === 3 ? 232 : mark.detailedTo,
    draw(site, y, parts, rings, fronts) {
      if (site.detail > 1 && i === 0) return cathedral(site, y, parts, rings, fronts);
      if (site.detail > 1 && i === 2) return townHall(site, y);
      mark.draw(site, y, parts, rings, fronts);
      if (site.detail > 1 && i === 1) palace(site, y);
      if (site.detail > 1 && i === 3) hospital(site, y);
    },
  })), { at: [-203.46, -365.83], reach: 148, draw: theatre }],
});
