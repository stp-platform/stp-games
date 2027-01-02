import { hex } from '../../../../cities/mason';
import type { Site } from '../../../../cities/street';
import { frame, limestone, recess, row, shade, sides, slate, trim } from '../../parts/streets/architecture';
import { texture } from '../../parts/streets/surfaces';
import type { prop } from '../../parts/streets/street';
import { figure } from './tracery';

// TL-C and V2620, the cut corner opposite the south end of the bridge.
// The more recent top floor stays in the original envelope.
export function canopy(site: Site) {
  const f = frame(site, 301.15, 6.4, 438.25, 162.98), iron = hex(0x252832);
  const { m, detail } = site;
  m.use('satin');
  f.box(iron, 0, 1.36, .36, 1.89, 2.79, .17);
  f.box(trim, 0, 5.43, 1.04, 3.94, .11, 1.61, 'ufd');
  f.box(iron, 0, 5.36, 1.86, 3.96, .075, .09);
  for (const k of sides) {
    f.bar(iron, k * 1.45, 4.63, .29, k * 1.45, 5.43, 1.76, .078);
    f.box(iron, k * 1.54, 3.68, .53, .13, .1, .62);
    m.turn(j => j === 1 ? shade : iron, f.at(k * 1.54, 3.32, .82),
      [[.082, 0], [.17, .25], [.26, .78], [0, 1.06]], 6);
  }
  if (detail < 1) return;
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * i / 8, x = 1.48 * Math.cos(a), h = 5.51 + .82 * Math.sin(a);
    const b = Math.PI * (i + 1) / 8;
    f.bar(iron, x * .58, 5.53, 1.85, x, h, 1.85, .039);
    if (i < 8) f.bar(iron, x, h, 1.85, 1.48 * Math.cos(b), 5.51 + .82 * Math.sin(b), 1.85, .071);
    if (detail >= 2) f.bar(iron, x * 1.27, 5.53, .24, x * 1.27, 5.53, 1.86, .037);
  }
}

// View along rue du Cardinal-Lemoine. The green cross axis is boulevard
// Saint-Germain. These stems and lanterns are beyond the race survey.
export function lemoine(site: Site, placeProp: typeof prop) {
  const far: Site = { ...site, detail: 0 };
  for (const [x, z] of [[284.5,477.2], [260.3,476], [249.2,475.3], [271.9,493.9], [246.2,491.9], [240,491.8]])
    placeProp(far, { kind: 0, at: [x, z], angle: 0, height: 14.5 + 1.8 * Math.sin(x) }, 6.42, true, 1.54);
  if (site.detail) {
    for (const [x, z] of [[283.7,441.1], [283.7,464.9], [262.1,476.1], [276.8,494.1], [262.5,501.2]])
      placeProp(far, { kind: 1, at: [x, z], height: 5.46, angle: 0 }, 6.4, true);
  }
}

// V687. Two opposed flights to the same station landing. Wall outlines
// 1278310130/1 and seventeen steps on ways 421837432 and 421837434.
// Dimensions below the top of the wall are estimated.
export function petitPont(site: Site) {
  const { m, detail } = site;
  const { box, at } = frame(site, -304.72, 6.51, 73.82, -156.8);
  const walk = hex(0x99938a), rail = hex(0x525049), middle = 7.47;
  // Fill the walk up to the parapet, leaving the two wells open.
  box(walk, 7.55, -.06, 9.28, 15.13, .11, 2.08, 'u');
  for (const [start, end] of [[0, 2], [6.37, 10.63], [14.98, 15.12]])
    box(walk, (start + end) / 2, -.06, middle, end - start, .11, 1.86, 'u');
  for (const sign of sides) {
    const first = sign === 1 ? 2 : 14.98;
    const last = first + sign * 4.37, centre = (first + last) / 2;
    for (const k of sides) {
      const d = middle + k * .79;
      box(limestone, centre, -.91, d, 4.39, 3.85, .21, 'lfbru');
      if (detail < 2) continue;
      box(trim, centre, 1.026, d, 4.47, .096, .234, 'lfbru');
      m.bar(rail, at(first, .85, d - k * .18), at(last, -1.97, d - k * .18), .057);
    }
    box(limestone, last, -.91, middle, .17, 3.85, 1.55, 'ufblr');
    if (detail < 2) {
      box(recess, centre, -.05, middle, 4.35, .04, 1.42, 'u');
      continue;
    }
    for (let i = 0; i < 17; i++) {
      const u = first + sign * (i + .5) * 4.37 / 17;
      box(i < 4 ? shade : recess, u, -.17 * i - .19, middle, 4.37 / 17, .18, 1.41, sign === 1 ? 'ul' : 'ur');
    }
    if (sign === 1) {
      box(trim, first - .42, .003, middle, .58, .035, 1.43, 'u');
      if (detail === 3) row(11, 1.34, d =>
        box(shade, first - .42, .026, middle + d, .42, .016, .057, 'u'));
    }
  }
  if (!detail) return;
  // A slim pole with a short side arm over the second entrance.
  box(rail, 9.43, 2.21, middle, .114, 4.5, .114, 'lrfb');
  box(rail, 9.43, 4.29, middle + .53, .092, .078, 1.12, 'lrfbd');
  box(trim, 9.43, 4.29, middle + 1.09, .26, .24, .18, 'lrfbd');
}

// BR-S / V687. A second, recessed profile across the water fills the
// interval before the bridge's own districts are loaded.
export function saintMichel(site: Site, placeProp: typeof prop) {
  const f = frame(site, -455.25, -1, -1.91, -55.6);
  f.box(shade, 24.6, 7.51, 0, 49.2, .68, 2.5);
  f.box(limestone, 24.6, 8.21, 0, 49.2, .72, 2.62);
  for (let i = 0; i < 4; i++) {
    f.box(limestone, i * 16.4, 3.82, -.91, 1.72, 6.74, 4.24, 'lrf');
    if (i === 0 || i === 3) continue;
    f.box(shade, i * 16.4, 3.34, 1.36, 2.19, .27, .42, 'lrfu');
  }
  // Keep the spring and crown at the elevations of the near model.
  for (const centre of [8.2, 24.6, 41]) {
    const section = (a: number) => {
      const u = centre + 7.34 * Math.cos(a), h = 2.4 + 4.2 * Math.sin(a);
      return { arch: f.at(u, h, 1.21), back: f.at(u, h, -3.03), top: f.at(u, 7.17, 1.21) };
    };
    let left = section(0);
    for (let i = 1; i <= 8; i++) {
      const right = section(i * Math.PI / 8);
      site.m.face(limestone, f.out, left.arch, right.arch, right.top, left.top);
      site.m.face(recess, [0, -1, 0], left.arch, right.arch, right.back, left.back);
      left = right;
    }
  }
  const quay = frame(site, -421.28, 0, -43.44, 29.39);
  quay.box(shade, 54.9, 3.2, -1.9, 111, 6.4, 1.95);
  quay.box(limestone, 54.9, 6.42, -1.87, 111, .26, 2.03);
  for (const [x, z] of [[-407.36,-41.15], [-413.31,-44.48], [-419.25,-47.6], [-416.65,-69.17], [-411.44,-76.29]])
    placeProp({ ...site, detail: 0 }, { kind: 0, at: [x, z], angle: 0, height: 12 }, 6.53, true);
}

function frontage(site: Site, y: number) {
  return (x: number, z: number, u: number, v: number) => {
    const f = frame(site, (x + u) / 2, y, (z + v) / 2, Math.atan2(v - z, u - x) * 180 / Math.PI);
    return { ...f, span: Math.hypot(u - x, v - z) };
  };
}

// TL23. Four window boxes below the first row at 23. Two carved
// brackets carry the balcony above the coach entrance at 27.
export function tournelleFronts(site: Site, y: number) {
  if (site.detail < 2) return;
  const wall = frontage(site, y);
  const boxes = wall(261.6, 417.3, 249.6, 411.6);
  for (const t of [.104, .353, .645, .896]) {
    const u = (t - .5) * boxes.span;
    boxes.box(recess, u, 4.43, .48, 1.37, .25, .36, 'flr');
    boxes.box(hex(0x46502f), u, 4.71, .51, 1.33, .41, .42, 'flru');
  }

  const f = wall(241.5, 407.8, 217.4, 396);
  const blue = hex(0x455258), blueLight = hex(0x59656a);
  f.box(blue, 0, 2.66, .63, 2.97, 5.38, .137, 'flr');
  f.box(recess, 0, 4.46, .72, 2.35, .96, .08, 'f');
  f.box(blueLight, 0, 3.89, .75, 2.79, .19, .21, 'fd');
  f.box(limestone, 0, 5.48, .8, 4.31, .25, 1.12, 'ufd');
  for (const k of sides) {
    f.box(limestone, k * 1.56, 2.57, .63, .32, 5.19, .48, 'lrf');
    f.box(shade, k * 1.51, 4.99, .91, .58, .76, .85, 'lrfd');
    f.bar(limestone, k * 1.51, 4.29, .76, k * 1.51, 5.28, 1.35, .41);
    if (site.detail === 3) {
      for (const h of [1.02, 2.87]) f.box(blueLight, k * .69, h, .74, 1.13, 1.51, .13, 'flru');
      f.box(blueLight, k * .4, 4.46, .797, .078, .99, .081, 'flr');
    }
  }
}

// SM19. The shop spans the whole parcel. Only its left five bays
// have half-round fanlights between the awning and the first sill.
export function fanlights(site: Site, y: number) {
  const { m, detail } = site;
  if (!detail) return;
  const { at, out, span, box } = frontage(site, y)(-379.1, 54.6, -400.3, 45.9);
  const pitch = span / 6.9, steps = detail === 3 ? 8 : 4;
  for (let i = 0; i < 5; i++) {
    const x = -.5 * span + pitch * (i + .5);
    const arc = (j: number, r: number, d: number) => {
      const a = j * Math.PI / steps;
      return at(x + r * Math.cos(a), 3.53 + r * .78 * Math.sin(a), d);
    };
    for (let j = 0; j < steps; j++) {
      m.face(recess, out, at(x, 3.53, .32), arc(j, 1.24, .32), arc(j + 1, 1.24, .32));
      if (detail < 2) continue;
      m.face(limestone, out, arc(j, 1.24, .5), arc(j, 1.39, .5), arc(j + 1, 1.39, .5), arc(j + 1, 1.24, .5));
      m.face(shade, [0, -1, 0], arc(j, 1.24, .5), arc(j + 1, 1.24, .5), arc(j + 1, 1.24, .32), arc(j, 1.24, .32));
    }
    if (detail === 3) for (const k of sides) box(trim, x + k * .39, 4.08, .384, .055, .72, .073, 'f');
  }
}

// PSJ and SM-W. The red awning and ground-level arches belong to the
// low corner footprint. The stone balconies sit on the volume behind it.
export function placeSaintMichel(site: Site, y: number) {
  const { m, detail } = site, wall = frontage(site, y);
  for (const f of [wall(-438, 30.5, -447.6, 26.5), wall(-448.1, 26.7, -454.8, 36.5)]) {
    const { box, span } = f;
    box(hex(0x778599), 0, 18.08, .135, span, 4.22, .19, 'f');
    box(limestone, 0, 12.98, .36, span, .22, .81, 'ufd');
    box(recess, 0, 13.93, .69, span, .11, .12, 'f');
    if (detail < 2) {
      box(trim, 0, 10.85, .043, span, 10.27, .081, 'f');
      texture(m, 1, 1, 382, 382);
      continue;
    }
    box(shade, 0, 15.97, .27, span, .21, .62, 'fud');
    row(3, span, x => {
      for (const h of [7.63, 11.19, 14.49, 17.21]) {
        const tall = h > 12 ? 1.99 : 2.41;
        box(recess, x, h, h > 16 ? .268 : .084, 1.45, tall, .16, 'f');
        box(trim, x, h, h > 16 ? .374 : .16, .074, tall, .083, 'f');
        box(limestone, x, h + tall / 2, .24, 1.92, .25, .49, 'fd');
        if (detail === 3) for (const k of sides) box(trim, x + k * .787, h, h > 16 ? .31 : .16, .14, tall, .33, 'lrf');
      }
      box(limestone, x, 6.34, .43, 2.23, .24, .91, 'ulrfd');
      box(trim, x, 7.15, .81, 2.27, .14, .25, 'ufd');
      for (const k of sides) {
        box(shade, x + k * .61, 6.08, .44, .25, .39, .75, 'lrf');
        box(trim, x + k * .987, 6.77, .799, .19, .75, .21, 'lrf');
      }
      row(7, 1.79, p => box(trim, x + p, 6.77, .8, .09, .71, .1, 'f'));
      box(recess, x, 10.69, .26, 1.43, .1, .15, 'f');
      box(recess, x, 16.75, .34, 1.51, .084, .09, 'f');
    });
    row(detail === 3 ? 25 : 12, span, x => box(recess, x, 13.5, .69, .05, .87, .05, 'f'));
    box(shade, -.39 * span, 20.58, -1.2, 1.1, 1.41, 1.46);
  }
}

// T915 and P15, 15 boulevard du Palais. The two upper walls of
// w53601012 continue above the shared edges of the low cafe w903951512.
// The ordinary party-wall pass cannot see either elevation from the bridge.
export function marcheNeuf(site: Site, y: number) {
  const { m, detail } = site;
  const iron = hex(0x292531), wood = hex(0x302928), pane = hex(0x3d464c), cream = hex(0xeee0bd);
  const wall = frontage(site, y);
  for (const f of [wall(-406.7, -72.4, -413.6, -62.3), wall(-413.6, -62.3, -402.3, -56.1)]) {
    const { box, span, at, out } = f;
    box(slate, 0, 19.7, .08, span, 3.2, .12, 'f');
    box(cream, 0, 6.16, .33, span, .23, .77, 'ufd');
    box(iron, 0, 7.21, .71, span, .105, .11, 'f');
    if (detail < 2) {
      for (const k of sides) {
        box(trim, k * span / 4, 10.69, .035, span / 2, 14.82, .06, 'f');
        texture(m, 1, 1, 254, 638);
      }
      continue;
    }
    row(4, span, x => {
      for (const h of [4.65, 7.64, 10.93, 14.05, 16.86]) {
        const high = h === 4.65 || h > 16 ? 1.73 : 2.19;
        box(pane, x, h, .073, 1.29, high, .137, 'f');
        box(trim, x, h, .164, .072, high, .08, 'f');
        box(shade, x, h - high / 2, .14, 1.61, .14, .32, 'fud');
        if (h > 9) box(iron, x, h - high / 2 + .61, .32, 1.39, .105, .06, 'f');
        if (detail === 3) for (const k of sides) box(trim, x + k * .703, h, .129, .13, high, .25, 'lrf');
      }
      m.face(trim, out, at(x - .88, 8.81, .24), at(x + .88, 8.81, .24), at(x, 9.23, .24));
      box(cream, x, 6.01, .47, .24, .44, .49, 'lrf');
      box(cream, x, 19.09, .26, 1.49, 1.93, .41, 'ulrf');
      box(pane, x, 19.05, .48, 1.14, 1.52, .09, 'f');
    });
    row(detail === 3 ? 29 : 13, span, x => box(iron, x, 6.73, .711, .054, .96, .045, 'f'));
  }
  // V877 and P15. The deep green return reads as a continuous band
  // from the first crossing. The lettering is deliberately absent.
  const awning = hex(0x23483c);
  for (const f of [wall(-408.8, -73.8, -415.5, -63.9), wall(-415.5, -63.9, -415, -61.3),
    wall(-415, -61.3, -403, -54.8)]) {
    const { box, span, at } = f;
    box(wood, 0, 1.64, .077, span, 3.32, .13, 'f');
    if (!detail) continue;
    const n = Math.max(1, Math.round(span / 2.44)), r = span / 2;
    row(n, span, x => {
      box(pane, x, 1.67, .17, span / n - .16, 2.11, .07, 'f');
      box(shade, x, 2.54, .24, span / n - .2, .117, .12, 'fd');
    });
    m.face(awning, [0, 1, 0], at(-r, 3.28, .11), at(r, 3.28, .11), at(r, 2.95, 1.38), at(-r, 2.95, 1.38));
    box(awning, 0, 2.82, 1.38, span, .35, .1, 'fd');
    box(cream, 0, 2.64, 1.38, span, .073, .12, 'f');
  }
}

// HD-BO. Three groups along the mapped upper quay. No pages, lettering
// or images. The open shutters lean back on diagonal metal stays.
export function boxes(site: Site) {
  const { m } = site;
  const green = hex(0x24453e), edge = hex(0x182e30), sky = hex(0x76878a);
  for (const [x, z, yaw] of [[217.47, -102.16, -148.95], [253.81, -80.27, -148.95], [333.41, -33.13, -150.44]]) {
    const f = frame(site, x, 6.82, z, yaw);
    if (site.detail < 2) {
      f.box(green, 0, 1.13, 0, 22.93, .83, .84);
      continue;
    }
    row(11, 22.93, (u, i) => {
      const open = [2, 3, 4, 8].includes(i);
      f.box(green, u, 1.06, 0, 2.04, .73, .88);
      const lip = open ? 1.45 : .49, top = open ? 2.4 : 1.45;
      m.face(open ? green : sky, [0, 1, 0], f.at(u - 1.02, 1.53, -.44), f.at(u + 1.02, 1.53, -.44),
        f.at(u + 1.02, top, lip), f.at(u - 1.02, top, lip));
      if (open) m.face(green, [0, -1, 0], f.at(u - 1.02, 1.53, -.44), f.at(u + 1.02, 1.53, -.44),
        f.at(u + 1.02, top, lip), f.at(u - 1.02, top, lip));
      f.box(edge, u, top, lip, 2.05, .052, .046);
      for (const k of sides) f.box(edge, u + k * .88, .86, .43, .06, .75, .084);
      if (!open) return;
      for (const k of sides) f.bar(slate, u + k, 1.18, .41, u + k, top, lip, .044);
      f.box(recess, u, 1.51, .24, 1.94, .74, .05, 'f');
      row(10, 1.89, (p, j) => {
        f.box([shade, trim, hex(0x953e36), sky][(i + j) % 4], u + p, 1.51, .39,
          .173, j % 3 ? .34 : .44, .24, 'lrfu');
      });
    });
  }
}

// BR-T. The base built by the bridge pack is measured from river level.
export function tournelle(site: Site) {
  const f = frame(site, 333.02, 0, 395.75, 30.46);
  f.box(limestone, 0, 15.13, 0, 2.03, 12.32, 2.11);
  f.box(limestone, 0, 12.74, .7, 2.69, 7.54, 1.61);
  f.box(limestone, 0, 11.81, 1.26, 2.12, 5.84, 1.38);
  for (const k of sides) f.box(trim, 0, 10.17, k * 1.85, 1.74, 3, 1.08);
  if (site.detail > 1) {
    for (let i = 0; i < 5; i++) {
      const t = i / 5, h = 10.45 + 2.34 * Math.sqrt(t);
      f.bar(limestone, 0, h, 4.63 - t * 3, 0, 10.45 + 2.34 * Math.sqrt(t + .2), 4.03 - t * 3, .99);
    }
    f.box(limestone, 0, 9.42, 4.63, 1.09, 2.59, 1.14);
    row(3, 1.97, u => f.box(trim, u, 20.26, 1.11, .26, .47, .23));
  }
  figure(site, f.at(0, 21.29, -.22), 4.78, limestone);
  figure(site, f.at(0, 21.29, .71), 2.36, trim);
}

// Dieu. Arched returns and roof lights above the retained river façade.
export function hospital(site: Site, y: number) {
  const f = frame(site, -113.45, y, -167.96, -155.6);
  for (const [u, span, top, d] of [[-47, 41, 15, .32], [0, 53, 19, 1.43], [47, 41, 15, .34]]) {
    row(10, span, (p, i) => {
      const x = p + u;
      if (i % 4 === 0) {
        f.box(limestone, x, 22.28, d - 4.91, 1.78, 3.23, 1.61);
        f.box(shade, x, 23.86, d - 4.91, 2.18, .39, 2);
      }
      for (const k of sides) f.box(trim, x + k * span * .38 / 10, top / 2, d + .68, .21, top, .63, 'lrf');
      for (const level of [0, 1, 2]) {
        const h = level * top / 3;
        f.box(shade, x, h + .52, d + .86, span * .088, .31, .86, 'fud');
        for (const k of sides) f.bar(limestone, x + k * span * .036, h + top / 3 - 1.42, d + .7,
          x + k * span * .02, h + top / 3 - .57, d + .7, .37);
      }
    });
  }
}
