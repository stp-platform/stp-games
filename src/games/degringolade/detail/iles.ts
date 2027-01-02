import type { Sites } from '../parts/streets/part';
import { cathedral } from './iles/cathedral';

export default (base: Sites): Sites => ({
  ...base,
  sites: base.sites.map((mark, i) => i ? mark : {
    ...mark,
    draw(site, ...args) {
      (site.detail > 1 ? cathedral : mark.draw)(site, ...args);
    },
  }),
});
