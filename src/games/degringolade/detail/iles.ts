import type { Sites } from '../parts/streets/part';
import { cathedral } from './iles/cathedral';
import { palace, theatre, townHall } from './iles/quays';

export default (base: Sites): Sites => ({
  ...base,
  sites: [...base.sites.map((mark, i): Sites['sites'][number] => ({
    ...mark,
    draw(site, y, parts, rings, fronts) {
      if (site.detail > 1 && i === 0) return cathedral(site, y, parts, rings, fronts);
      if (site.detail > 1 && i === 2) return townHall(site, y);
      mark.draw(site, y, parts, rings, fronts);
      if (site.detail > 1 && i === 1) palace(site, y);
    },
  })), { at: [-203.46, -365.83], reach: 148, draw: theatre }],
});
