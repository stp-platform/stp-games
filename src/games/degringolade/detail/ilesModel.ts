import type { Sites } from '../parts/streets/part';
import type { FittedSites } from './shops';
import type { Tools } from './tools';
import { lights, terrace } from './iles/montebello';
import { boxes, canopy, fanlights, hospital, lemoine, marcheNeuf, petitPont, placeSaintMichel, saintMichel, tournelle, tournelleFronts } from './iles/river';
import { fronts } from './ilesShops';

export default (base: Sites,
  { roadway, pavement, placement, treeBed, foot, shops, fixtures, prop }: Tools,
  { cathedral, chevet, bourbon, palace, theatre, townHall }: typeof import('./iles/cathedral') & typeof import('./iles/quays'),
): FittedSites => ({
  ...base,
  districtReach: 198,
  keepDistantBands: true,
  shopfronts: fronts,
  // Long diagonal to the eastern end of Notre-Dame across the Seine.
  hazeDensity: .00069,
  canopy([x, z]) {
    // V1003. The two rows almost meet above the boulevard du Palais.
    // T915. The three trees across the bridge hide much of the cafe.
    if (x < -397 && x > -424 && z > -60 && z < -37) return [1.52, 15.32 + 1.3 * Math.sin(x)];
    if (x > -431 && x < -376 && z < -63 && z > -141) return [1.88, 18.16 + .8 * Math.sin(x)];
    // QB. The crown of the plane near the parapet rises past the
    // shop and first two storeys, leaving the corner gable visible.
    if (Math.hypot(x - 444.4, z - 136.6) < .55) return [1.32, 14.86];
    if (x < -312 && z < -29 && z > -238) return 1.41;
    // V296 and V412. Broader trees along the high walk at Montebello.
    if (z > 164 && x < 158 && x > -187) return 1.23;
    return 1;
  },
  fixtures: fixtures(({ at: [x, z], angle }) => {
    // The plinth and finial are an additional casting on each bridge lamp.
    if ((z < -270 && z > -345 && Math.abs(x + .41*z + 425.4) < 11.3) || // Change
        (z < -12 && z > -62 && Math.abs(x + .67*z + 473.5) < 14.2) || // Saint-Michel
        (z > 64 && z < 144 && Math.abs(x + .57*z - 544.7) < 10.4)) // Marie
      return [63, -angle * Math.PI / 180];
    return undefined;
  }),
  surface: roadway('iles', [
    0.1, 105.1, 179.6, 263.8, 290.6, 358, 418.1, 451.3, 531, 661.5, 687.5,
    853.1, 883, 937.9, 958.1, 1071.1, 1175.3, 1193.8, 1302.1, 1341.1, 1431.4, 1481.8,
    1582, 1613.6, 1739.5, 1778.1, 1946, 1970.1, 2186.5, 2212.3, 2304.8, 2317.9, 2383.5,
    2394.8, 2473.4, 2487, 2617.5,
  ]),
  // Four plane trees below the second surveyed length of quay. Their
  // roots are on the lower walk, 4.33 m below the race. Keep the lamp
  // on top of the wall. This line follows the mapped coping.
  footing([x, z], kind) {
    if (kind || x < 177.18 || x > 284.23) return;
    const distance = 351 + (x - 177.18) * (401.81 - 351) / (284.23 - 177.18) - z;
    return distance > 1 && distance < 17 ? 2.1 : undefined;
  },
  furniture: treeBed,
  banks(add, road) {
    base.banks?.(add, road);
    shops([add, road], fronts);
    const quay = foot([450, 151.2], road);
    add([450, 151.2], site => bourbon(site, quay));
    add([-309.8, 63.5], placement('furniture', petitPont));
    const arcades = foot([-389.7, 50.25], road);
    add([-389.7, 50.25], site => fanlights(site, arcades));
    const place = foot([-438, 30.5], road);
    add([-438, 30.5], site => placeSaintMichel(site, place));
    const corner = foot([-415, -61.3], road);
    add([-415, -61.3], site => marcheNeuf(site, corner));
    add([333.02, 395.75], tournelle);
    const entrance = foot([229.45, 401.9], road);
    add([229.45, 401.9], site => tournelleFronts(site, entrance));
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
      // Concrete cycle separator, with gaps across the mapped crossings.
      [4, 102, 1, 2.73, 0x66696b, 1.55, true], [109, 136, 1, 2.73, 0x66696b, 1.55, true],
      [158, 264, 1, 2.7, 0x66696b, 1.55],
      [290, 448, 1, 2.63, 0x66696b, 1.55], [637, 824, 1, 2.22, 0xaa5a64, .08],
      [1198, 1291, -1, 2.94, 0x686664, .41, true],
      [1817, 2053, 1, 2.53, 0x64696b, 1.58],
    ]);
  },
  sites: [...base.sites.map((mark, i): Sites['sites'][number] => ({
    ...mark,
    detailedTo: i === 0 ? 185 : i === 3 ? 232 : mark.detailedTo,
    draw(site, y, parts, rings, fronts) {
      if (site.detail > 1 && i === 0) return cathedral(site, y, parts, rings, fronts);
      if (site.detail > 1 && i === 2) return townHall(site, y);
      mark.draw(site, y, parts, rings, fronts);
      if (i === 0) chevet(site, y, parts);
      if (site.detail > 1 && i === 1) palace(site, y);
      if (site.detail > 1 && i === 3) hospital(site, y);
    },
  })), { at: [-203.46, -365.83], reach: 148, draw: theatre },
    { at: [301.15, 438.25], reach: 145, draw: canopy },
    { at: [265.21, 483.96], spans: [[2484, 2644]], detailedTo: 0, draw: site => lemoine(site, prop) },
    { at: [-442, -22], spans: [[547, 807]], detailedTo: 0, draw: site => saintMichel(site, prop) }],
});
