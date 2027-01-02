import { dim, hex, type Paint } from '../../../cities/mason';
import type { Site } from '../../../cities/street';
import { frame, limestone, recess, row, shade, sides, slate, trim } from '../parts/streets/architecture';
import { building } from '../parts/streets/building';
import type { Sites } from '../parts/streets/part';
import type { FittedSites } from './shops';
import type { Tools } from './tools';
import { lepicBend } from './lepicBend';
import { fronts } from './montmartreShops';

type Wall = ReturnType<typeof frame>;
const iron = hex(0x242b29), pine = hex(0x495931), white = hex(0xfff6dc);
const timber = hex(0x705238), walnut = hex(0x352924), blue = hex(0x193043);

function hedge(site: Site, f: Wall, u: number, h: number, d: number, width: number) {
  f.box(pine, u, h, d, width, .55, .63);
  row(Math.ceil(width * 2.4), width, (x, i) => {
    const r = .31 + .073 * Math.cos(i * 2.74);
    site.m.turn(dim(pine, .72 + .13 * (i % 5)), f.at(u + x, h + .12 * Math.sin(i * 7), d + .27),
      [[0, -.31], [r, -.14], [r * .87, .29], [0, .44]], 4);
  });
}

function arch(site: Site, f: Wall, y: number, r: number, d: number, depth: number, paint: Paint) {
  const n = 20;
  for (let i = 0; i < n; i++) {
    const p = (j: number, radius: number, z: number) => f.at(radius * Math.cos(j * Math.PI / n), y + radius * Math.sin(j * Math.PI / n), z);
    site.m.face(paint, f.out, p(i, r, d), p(i + 1, r, d), p(i + 1, r + .39, d), p(i, r + .39, d));
    site.m.face(dim(paint, .61), [0, -1, 0], p(i, r, d), p(i + 1, r, d), p(i + 1, r, d - depth), p(i, r, d - depth));
    site.m.face(dim(paint, .84), [0, 1, 0], p(i, r + .39, d), p(i + 1, r + .39, d), p(i + 1, r + .39, d - depth), p(i, r + .39, d - depth));
    for (const a of [r + .04, r + .35]) site.m.bar(trim, p(i, a, d + .025), p(i + 1, a, d + .025), .055);
  }
}

// CRadet, MR-2, D0458. Follow the diagonal wall between the two
// shopfronts, separate from the centre and the bearing of the windmill.
function gate(site: Site, y: number) {
  const f = frame(site, 171.635, y, -170.893, -28.83);
  f.box(blue, 0, 1.55, .32, 7.12, 3.61, .46);
  f.box(recess, 0, 1.72, .63, 2.32, 3.71, .17);
  for (const k of sides) {
    f.box(blue, k * .52, 1.36, .91, .84, 2.71, .15);
    f.box(hex(0x35373a), k * .52, 1.74, 1, .71, 1.69, .081);
    f.box(walnut, k * .52, .57, 1, .68, .49, .074);
    f.box(hex(0x996b3f), k * .21, 1.01, 1.07, .037, .43, .12);
  }
  f.box(trim, 0, 2.76, .92, 2.18, .16, .47);
  row(13, 1.86, u => f.box(iron, u, 3.19, 1, .054, 1.14 - u * u, .064));
  f.box(hex(0x762e2b), 0, .17, 1.22, 1.72, .05, 1.19);
  f.box(walnut, 0, .07, .91, 1.94, .16, .71);
  for (const k of sides) {
    f.box(limestone, k * 2.56, .32, .58, 2.11, 1.21, .64);
    f.box(trim, k * 2.56, .92, .65, 2.11, .11, .68);
    f.box(white, k * 1.23, 1.37, 1, .62, 2.97, .92);
    for (const h of [.23, 1.04, 2.72]) f.box(trim, k * 1.23, h, 1.07, .69, .12, 1.04);
    f.box(shade, k * 1.22, 1.74, 1.468, .38, .88, .04, 'f');
    f.box(limestone, k * 1.22, 1.74, 1.496, .31, .77, .02, 'f');
    row(12, 1.97, u => f.box(iron, k * (2.57 + u), 1.95, .79, .032, 2.04, .042, 'lrf'));
    for (const h of [1.17, 2.54, 2.85]) f.box(iron, k * 2.57, h, .78, 2.05, .06, .07);
    f.box(iron, k * 1.41, .46, 2.13, .095, 1.03, .1);
    site.m.turn(iron, f.at(k * 1.41, .96, 2.13), [[.08, 0], [.08, .12], [0, .17]], 6);
    hedge(site, f, k * 2.56, 2.98, .82, 2.13);
  }
  arch(site, f, 2.78, .94, 1.51, .91, white);
  for (let i = 0; i < 15; i++) {
    const t = i * Math.PI / 14;
    hedge(site, f, 1.57 * Math.cos(t), 2.93 + 1.44 * Math.sin(t), 1, .31);
  }
  const shop = frame(site, 165.093, y, -167.167, 7.15);
  shop.box(blue, 0, 1.57, .17, 4.47, 3.57, .56);
  row(3, 4.22, u => {
    shop.box(iron, u, 1.58, .46, 1.17, 2.22, .13);
    shop.box(blue, u, 2.02, .54, 1.22, .081, .1);
  });
  shop.box(trim, 0, 3.27, .35, 4.58, .24, .67);
  hedge(site, shop, 0, 3.66, .19, 4.46);
  for (const k of sides) {
    hedge(site, f, 2.77 * k, 1.04, 1.08, 1.37);
    f.box(blue, 2.52 * k, .58, 1.16, 1.69, .74, .11);
  }
}

// The pollarded branches stand in front of both mills in the winter
// references. Keep clear of the gate and the outer edge of the road.
function planeTree(f: Wall, u: number, d: number, h: number) {
  const bark = hex(0x554838);
  f.bar(bark, u, -.42, d, u - .21, h * .33, d + .08, .41);
  for (const k of sides) {
    const tip = u + k * h * (.14 + .052 * Math.sin(u + k)), middle = u + k * h * .12;
    f.bar(bark, u - .21, h * .31, d, middle, h * .54, d - k * .13, .28);
    f.bar(bark, middle, h * .54, d - k * .13, tip, h * .86, d + k * .4, .18);
    for (const t of sides) {
      const top = h * (1 + .096 * Math.cos(t + 4 * u + k));
      const x = tip + t * h * .09;
      f.bar(bark, tip, h * .84, d + k * .4, x, top, d + k * .61, .078);
      f.bar(bark, x, top, d + k * .61, x + t * .31, top + .42, d + k * .91, .039);
      f.bar(bark, middle, h * .54, d - k * .13, middle + t * h * .15, h * .68, d - t, .1);
    }
  }
}

// CDre1. The coloured shutters, flower boxes and striped cloth stand
// proud of the reveals. Both faces share the shop's horizontal roof line.
function drevet(site: Site, y: number) {
  const paint = hex(0x396b43), sage = hex(0xb5cfab);
  for (const [x, z, a, span, bays] of [[420.17, 8.085, -157.11, 5.26, 2], [424.69, 12.19, -116.66, 5.43, 1]]) {
    const f = frame(site, x, y, z, a);
    f.box(paint, 0, .36, .38, span, .96, .27);
    f.box(sage, 0, 2.88, .36, span, .52, .26);
    f.box(sage, 0, 6.06, .3, span, .35, .7);
    f.box(white, 0, 6.23, .32, span, .08, .73);
    row(24, span, (u, i) => {
      const cloth = i % 2 ? white : sage;
      const p = (t: number, v: number, d: number) => f.at(u + t * span / 48, v, d);
      const l = p(-1, 2.69, .29), r = p(1, 2.69, .29), left = p(-1, 1.98, 1.39), right = p(1, 1.98, 1.39);
      site.m.face(cloth, [0, 1, 0], left, right, r, l);
      site.m.face(dim(cloth, .77), [0, -1, 0], l, r, right, left);
      f.box(cloth, u, 1.88, 1.39, span / 24, .21, .06, 'fud');
    });
    row(bays, span, u => {
      f.box(iron, u, 4.61, .36, 1.23, 1.83, .13);
      f.box(white, u, 4.61, .46, .054, 1.83, .05);
      for (const k of sides) f.box(paint, u + k * .91, 4.59, .41, .52, 1.94, .19);
      f.box(paint, u, 3.59, .61, 1.38, .27, .47);
      if (site.detail > 1) hedge(site, f, u, 3.82, .64, 1.21);
    });
    if (site.detail > 1) {
      const u = bays === 2 ? 0 : span * .37;
      f.bar(iron, u, 4.69, .26, u, 4.89, .91, .049);
      site.m.turn(iron, f.at(u, 4.89, .9), [[.057, -.7], [.22, -.21], [.25, -.18], [.04, 0]], 5);
      site.m.turn(trim, f.at(u, 4.89, .9), [[.082, -.63], [.21, -.25]], 5);
    }
  }
}

function abbesses(site: Site, y: number) {
  const canvas = hex(0xe5ad46), roses = [hex(0xa23544), hex(0xd8858e), white, pine];
  for (const [x, z, a, span] of [[168.9, 98.18, -148.09, 8.35], [170.58, 107.31, -74.94, 14.34]]) {
    const f = frame(site, x, y, z, a);
    f.box(walnut, 0, .52, .39, span, 1.06, .27);
    f.box(canvas, 0, 2.6, 1.19, span, .42, .17);
    f.box(pine, 0, 3.39, .59, span, .49, .72);
    if (site.detail > 1) row(Math.ceil(span * 3.4), span, (u, i) => {
      site.m.turn(roses[i % 4], f.at(u, 3.52 + .23 * Math.sin(i * 3.62), .89),
        [[0, -.37], [.27, -.19], [.23, .13], [0, .26]], 4);
    });
  }
}

// Keep the four original lattice sails and pivots. The rear stairs and
// galleries are specific to the Blute-Fin (MB-AR), not the Radet.
function joinery(site: Site, f: Wall, w: number, d: number, base: number, h: number, radet: boolean) {
  site.m.use('wood');
  const top = base + h;
  for (const k of sides) {
    row(17, d, (z, i) => f.box(dim(timber, (radet ? 1.34 : .84) + .06 * (i % 4)), k * (w / 2 + .07),
      base + h / 2, z, .09, h, d / 18, 'lrfb'));
    f.box(walnut, k * w / 2, base + h / 2, d / 2 + .07, .14, h, .14);
    f.bar(walnut, k * (w / 2 + .22), top, d * .54, 0, top + (radet ? 1.81 : 2.31), d * .38, .12);
    f.bar(timber, k * w / 2, top - 1.23, d * .52, 0, top + .21, d * .63, .12);
    for (let i = 0; i < 8; i++) {
      const t = i / 8;
      f.box(dim(walnut, 1.28 + .13 * (i % 2)), k * (w * .54 + .07) * (1 - t),
        top + t * (radet ? 1.8 : 2.3), 0, .28, .13, (d + .43) * (1 - .31 * t), 'lrfu');
    }
  }
  for (const r of [.27, .17, .097]) f.box(r === .17 ? shade : iron, 0, top + .29, d / 2 + 1.43 - r, 2 * r, 2 * r, .19);
  if (radet) {
    planeTree(f, -3.61, 5.78, 8.95);
    return;
  }
  for (const [high, back] of [[base + 1.76, -d / 2], [top + 1.88, -.72]]) {
    f.box(timber, 0, high, back - .56, 3.37, .19, 1.26, 'lrfubd');
    row(18, 3.37, u => f.box(timber, u, high + .47, back - 1.14, .049, .94, .061));
    f.box(walnut, 0, high + .96, back - 1.14, 3.44, .094, .11);
  }
  for (const k of sides) f.bar(timber, k * .61, base + 2.42, -2.6, k * .61, base + .53, -3.92, .11);
  for (let i = 0; i < 10; i++) f.box(timber, 0, base + 1.69 - .19 * i, -2.54 - .15 * i, 1.23, .12, .21);
  site.m.turn(hex(0x798957), f.at(0, base - .38), [[2.73, 0], [3.27, .03], [3.27, .37], [0, .39]], 24);
  site.m.use('stone');
  f.box(shade, 0, -1.44, 5.53, 18.4, 4.43, 1.28);
  f.box(trim, 0, .82, 5.56, 18.6, .22, 1.57);
  f.box(pine, 0, -.41, 2.61, 17.9, 2.18, 5.72);
  for (const k of sides) {
    hedge(site, f, k * 4.47, 1.07, 4.77, 9.02);
    planeTree(f, k * 4.53, 5.35, 8.27);
    planeTree(f, k * 7.18, 3.49, 9.74);
    for (const h of [1.29, 1.68]) f.box(iron, k * 4.5, h, 5.89, 9, .06, .074);
    row(20, 9, u => f.box(iron, k * (4.5 + u), 1.41, 5.89, .067, 1.08, .081, 'lrf'));
  }
}

function fountain(site: Site, y: number) {
  const f = frame(site, 317.19, y, -127.4, 16.6);
  const { m } = site;
  f.box(hex(0xceaaa0), 0, 3.4, .22, 3.61, 7.01, .58);
  // Close the underside of the stairs seen uphill from the bend.
  f.box(shade, 0, -1.38, 1.08, 3.61, 2.82, 3.11, 'lrf');
  if (site.detail < 2) return;
  f.box(shade, 0, 3.62, .53, 2.39, 3.95, .15);
  arch(site, f, 4.65, 1.21, 1.15, .62, limestone);
  for (const k of sides) f.box(limestone, k * 1.43, 2.26, .79, .39, 4.83, .69);
  for (const h of [1.54, 4.68, 6.49]) f.box(trim, 0, h, .79, 3.58, .19, .96);
  for (let i = 0; i < 5; i++) f.box(limestone, 0, 1.12 - i * .24, 1.33 + i * .17, 3.61, .28, 1.32);
  m.turn(limestone, f.at(0, 1.23, 1.33), [[.81, 0], [1.24, .31], [1.28, .43], [0, .43]], 8);
  m.turn(iron, f.at(0, 1.68, 1.14), [[.48, 0], [.17, .32], [.15, .69], [.55, 1.04],
    [.68, 1.58], [.73, 1.71], [.4, 1.91], [.35, 2.15], [.52, 2.21], [0, 2.21]], 16);
  for (const k of sides) for (let i = 0; i < 8; i++) {
    const p = (j: number) => f.at(k * (.46 + .38 * Math.cos(j * Math.PI / 4)), 3.74 + .47 * Math.sin(j * Math.PI / 4), 1.14);
    m.bar(iron, p(i), p(i + 1), .12);
  }
  f.bar(slate, 0, 3.03, 1.75, 0, 3.03, 1.98, .13);
  f.bar(hex(0x91b8c4), 0, 3.03, 1.98, 0, 1.62, 2.13, .038);
}

// SC-2, Sacree. Only the lanterns and upper drum clear the real
// skyline. Keep the mapped sight line intervals on the original site.
function lanterns(site: Site) {
  for (const [x, z, h, r] of [[604.3, -93.8, 73, 2.54], [591.49, -79.2, 46, 1.43],
    [618.7, -80.94, 46, 1.43], [617.47, -108.67, 46, 1.43], [588.78, -106.55, 46, 1.43]]) {
    const y = 39 + h;
    site.m.turn(recess, [x, y, z], [[r, .24], [r * .94, r * 1.77], [0, r * 1.77]], 10);
    site.m.turn(white, [x, y, z], [[r * 1.22, r * 1.69], [r * 1.04, r * 2.33], [r * .71, r * 2.81], [0, r * 3.33]], 10);
    row(10, Math.PI * 2, a => site.m.box(white, [x + Math.sin(a) * r, y + r * .88, z + Math.cos(a) * r], [r * .23, r * 1.93, r * .23]));
  }
  for (const h of [90.6, 93, 96.34]) site.m.turn(trim, [604.3, h, -93.8], [[11.15, -.47], [11.31, 0], [10.12, .38]], 24);
  row(32, 360, a => {
    const f = frame(site, 604.3, 93.36, -93.8, a);
    f.box(recess, 0, 1.24, 10.38, 1.58, 2.45, .14, 'f');
    f.box(white, .89, 1.24, 10.42, .33, 2.78, .47, 'lrf');
  });
}

// C66. Separate courtyard elevation behind the low lodge. The garden
// boundary and the correspondence with this setback are estimates.
function courtyard(site: Site, y: number) {
  const f = frame(site, -46.9, y, -144.85, 116.67);
  f.box(white, 0, 6, .083, 10.1, 12.06, .23, 'lrfu');
  for (let j = 0; j < 3; j++) {
    const h = 3.51 + j * 2.82;
    f.box(trim, 0, h - .14, .31, 10.16, .18, .48, 'fud');
    const niche = hex(0x827460);
    f.box(niche, 0, h + .84, .22, .68, 1.68, .043, 'f');
    if (site.detail > 1) {
      for (let i = 0; i < 8; i++) {
        const arc = (j: number, r: number) => f.at(r * Math.cos(j * Math.PI / 8), h + 1.68 + r * Math.sin(j * Math.PI / 8), .27);
        site.m.face(niche, f.out, arc(i, .34), arc(i + 1, .34), arc(0, 0));
        site.m.face(trim, f.out, arc(i, .34), arc(i + 1, .34), arc(i + 1, .42), arc(i, .42));
      }
      site.m.turn(trim, f.at(0, h, .47), [[.23, 0], [.14, .55], [.18, 1.02], [.071, 1.19], [.126, 1.34], [0, 1.49]], 7);
      f.bar(trim, .17, h + 1.01, .51, -.17, h + .46 + .15 * j, .63, .094);
    }
    for (const u of [-3.87, -1.94, 1.94, 3.87]) {
      f.box(recess, u, h + .97, .23, 1.04, 1.92, .056, 'f');
      if (site.detail < 2) continue;
      const shut = j === 1 ? u < 2 : j ? u > 0 : u < 0;
      for (const k of sides) {
        f.box(trim, u + .57 * k, h + .96, .31, .13, 1.95, .24, 'lrf');
        const leaf = u + (shut ? .25 : .77) * k;
        f.box(white, leaf, h + 1, .43, .49, 1.86, .084);
        row(11, 1.69, v => f.box(shade, leaf, h + 1 + v, .48, .38, .039, .025, 'f'));
      }
      f.box(trim, u, h + 2, .32, 1.19, .13, .26, 'fud');
      if (!shut) f.box(white, u, h + 1, .27, .07, 1.89, .091, 'f');
      f.box(iron, u, h + .61, .55, 1.07, .068, .11, 'fud');
      row(6, .96, p => f.box(iron, u + p, h + .31, .53, .031, .63, .042, 'f'));
    }
  }
  f.box(slate, 0, 12.03, .17, 10.19, .19, .65);
  const wall = frame(site, -52.27, y, -149.89, 115.7);
  wall.box(shade, 0, .31, 0, 5.53, 1.36, .47);
  wall.box(iron, 1.49, 1.42, .26, 2.41, 2.85, .13);
  if (site.detail < 2) return;
  row(12, 2.32, u => wall.box(iron, 1.49 + u, 3.09, .26, .049, .58, .081));
  for (const h of [1.31, 1.87, 2.35, 2.85]) hedge(site, wall, -1.16, h, .13, 3.21);
  site.m.turn(iron, wall.at(.19, 0, .61), [[.13, 0], [.086, .83], [.058, 3.49],
    [.19, 3.6], [.29, 4.19], [0, 4.39]], 6);
  wall.box(trim, .19, 3.88, .64, .35, .48, .44);
}

// V492. The shutter is set between stone jambs, under a continuous
// balcony. The exact division between the two parcels is uncertain.
function carriage(site: Site, y: number) {
  const f = frame(site, 214.41, y, -138.62, -144.21);
  const green = hex(0x174338), shade = hex(0x0b2827);
  f.box(shade, 0, 1.43, .412, 3.97, 3.52, .2, 'lrf');
  for (const k of sides) f.box(limestone, k * 2, 1.32, .38, .32, 3.63, .77, 'lrf');
  for (let j = 0; j < 6; j++)
    f.box(dim(green, 1 - j * .047), 0, .213 + j * .513, .572, 3.68, .461, .118, 'fud');
  if (site.detail < 2) return;
  f.box(trim, 0, 3.29, .529, 4.23, .24, .87);
  f.box(shade, 0, .061, .592, 3.68, .094, .22);
  for (const k of sides) {
    f.box(shade, k * 1.845, 1.57, .589, .108, 3.08, .21);
    f.bar(limestone, k * 1.63, 3.21, .98, k * 1.63, 2.64, .37, .21);
  }
}

// CGab1. Leave irregular breaks in the vines to show the rubble wall.
function gardenWall(site: Site, f: Wall, seed: number) {
  const { m, detail } = site;
  const stone = hex(0x948772);
  f.box(stone, 0, 1.44, 0, 5.26, 3.4, .48, 'lrfu');
  f.box(limestone, 0, 3.19, .05, 5.26, .18, .69, 'lfur');
  if (detail < 1) return;
  for (let j = 0; j < 6; j++) {
    const u = j * .86 - 2.13, noise = Math.sin(3.11 * seed + j * 2.48);
    const d = 2.98 + .58 * noise;
    m.turn(dim(pine, .77 + .29 * noise), f.at(u, d, .34),
      [[0, -.65], [.48, -.23], [.75, .73], [.54, 1.1], [0, 1.31]], 5);
    if (detail > 1 && j % 2) f.bar(pine, u, d, .37, u + .18, d - 1.34 - noise, .29, .089);
  }
  if (detail < 2) return;
  for (let j = 0; j < 7; j++) {
    const t = j % 2 ? .18 : -.21;
    row(6, 4.84, (u, i) => f.box(dim(stone, 1.19 + .08 * Math.sin(i * 3.57 + j)),
      u + t, .18 + .38 * j, .269, .778, .352, .09, 'uf'));
  }
}

// L88 and L88R. The two short survey edges (80 and 81 cm) make a
// single entrance across the corner. Use the October 2024 colours of V370.
function tholoze(site: Site, y: number) {
  const { m, detail } = site, f = frame(site, 102.066, y, -164.276, 146.94);
  const navy = hex(0x103b66), cloth = hex(0x92432d);
  f.box(navy, 0, 1.86, .091, 1.67, 3.72, .18, 'f');
  f.box(recess, 0, 1.43, .187, 1.13, 2.86, .14, 'f');
  // The opening under the cornice is glazed. The one below it is blind.
  f.box(shade, 0, 5.48, .073, 1.08, 2.26, .13, 'f');
  f.box(limestone, 0, 5.48, .15, .93, 2.09, .09, 'f');
  f.box(blue, 0, 9.38, .073, 1.16, 2.71, .13, 'f');
  if (!detail) return;
  const root = (s: number) => f.at(s * .98, 3.12, .16);
  const edge = (s: number) => f.at(s * 1.66, 2.45, 1.76);
  m.face(cloth, f.out, root(-1), root(1), edge(1), edge(-1));
  m.face(dim(cloth, .7), [0, -1, 0], edge(-1), edge(1), root(1), root(-1));
  f.box(cloth, 0, 2.34, 1.76, 3.34, .26, .081, 'lfdr');
  f.box(trim, 0, 7.47, .14, 1.84, .17, .39, 'fdu');
  f.box(iron, 0, 11.59, .15, 1.9, .17, .37, 'fdu');
  if (detail < 2) return;
  for (const k of sides) {
    f.box(navy, k * .627, 1.49, .216, .153, 3, .22, 'lrf');
    f.box(trim, k * .607, 9.4, .188, .115, 2.8, .27, 'lrf');
    f.bar(iron, k * .69, 2.14, .24, k * 1.46, 2.45, 1.74, .039);
  }
  f.box(trim, 0, 9.4, .195, .065, 2.66, .118, 'lf');
  f.box(iron, 0, 8.62, .42, 1.41, .075, .07, 'uf');
  row(8, 1.39, u => f.box(iron, u, 8.24, .42, .041, .72, .047, 'f'));
}

// The side streets at the fork project onto the two nearest sectors.
// Even the last plots down Joseph de Maistre used to get the same
// mouldings as the shop immediately beside the driver. Keep their
// detached shopfronts and ledges. All eight upper grids are estimates.
const forkReturns = new Set([2, 3, 4, 5, 11, 56, 57, 59]);
// V4, V56, V1378. The oak at the fork is OSM node 5218708415.
const oak = (x: number, z: number) => Math.hypot(x + 31.499, z + 23.676) < .12;
export default (base: Sites,
  { roadway, pavement, placement, treeBed, foot, shops, fixtures, returns }: Tools,
  { maistre, slopingFork, lepic, gardenGable }: typeof import('./maistre'),
): FittedSites => ({
  ...base,
  // On the hill, a second switchback can fall within the same radius.
  // Keep the 105 m intermediate range and half a sector of overlap.
  // The mapped skyline and the sight lines to the mills are independent.
  districtReach: 124,
  shopfronts: fronts,
  junctions: slopingFork,
  envelope(site, index, b, y, ground) {
    if (index === 123) { // 87 rue Lepic, OSM way 77937825
      building(site, { ...b, wall: 0xd4d0c6, fronts: undefined }, y, new Map(), ground);
      gardenGable(site, b, y);
      return true;
    }
    if (!forkReturns.has(index)) return lepicBend(site, index, b, y, ground);
    const shell = { ...b, ordinary: true, fronts: undefined };
    building({ ...site, detail: site.detail >= 2 ? 1 : 0 }, shell, y, new Map(), ground, 'B');
    return true;
  },
  paving(station) {
    if (station < 615 || station > 1270) return 'fan';
    if (station >= 635 && station < 1060) return 'square';
    return 'plain';
  },
  fixtures(objects, locate, jobs) {
    return fixtures()(objects, at => {
      const [x, z] = at;
      const nearCafe = x > -17 && x < -10 && z > -5 && z < 3;
      const atFork = x > -31 && x < -26 && z > -23 && z < -20;
      const [s, height] = locate(at);
      // The tables on the first few metres of Tholozé stand on the
      // flat crossing, not the extrapolated grade of the race lane.
      const atTables = x > 92 && x < 101 && z > -164 && z < -161;
      return [s, atTables ? 22.27 : nearCafe || atFork ? -.016 : height];
    }, jobs);
  },
  footing: ([x, z], kind) => !kind && oak(x, z) ? -.016 : undefined,
  surface: roadway('montmartre', [
    41.4, 56.5, 167.2, 318.2, 456, 469, 581.3, 625.5, 637.9, 771.8, 783.8,
    818, 830.3, 989.4, 1026.9, 1066.3, 1076.3, 1149.8, 1162.7, 1181.5, 1273.9, 1288.6,
    1347, 1367.3, 1385.5,
  ]),
  furniture: treeBed,
  // V700. The crowns project over the wall of the garden.
  canopy([x, z]) {
    // V559. The six mapped stems are in the hollow in front of the
    // school. Only the lower floors disappear behind the crowns.
    if (x > 288 && x < 302.1 && z < -77 && z > -96) return [1.18, 6.5 + .76 * Math.cos(z)];
    return oak(x, z) ? 1.4 : x > 360 && z < -13 ? 1.32 : 1;
  },
  banks(add, road) {
    base.banks?.(add, road);
    // Both branches and the last stretch of Abbesses share the near mesh.
    // Keep the inset doors, glazing, projecting cornices and canvas here.
    // Skip the 45 mm mouldings and awning rods at the crowded fork.
    shops([(p, draw) => {
      if (Math.hypot(...p) > 80) return add(p, draw);
      add(p, placement('shop', site => {
        const detail = site.detail === 3 ? 2 : site.detail === 2 ? 1 : site.detail;
        draw({ ...site, detail });
      }));
    }, road], fronts);
    add([-28.64, -21.7], placement('furniture', maistre));
    const cafe = foot([106.444, -164.259], road);
    add([102.74, -164.709], placement('shop', site => tholoze(site, cafe)));
    // The approach to Berthe passes a walled garden on the uphill side.
    const step = foot([214.41, -138.62], road);
    add([214.41, -138.62], placement('shop', site => carriage(site, step)));
    lepic(add, road, foot, placement);
    for (let j = 0; j < 7; j++) {
      const x = 370.32 + 4.72 * j, z = -22.99 + 2.09 * j;
      const y = foot([x, z], road);
      add([x, z], placement('furniture', site => gardenWall(site, frame(site, x, y, z, 23.88), j)));
    }
    pavement([add, road], [
      // The railings on the bend.
      ['cross', 1, 172, 190, 1.96, .79],
      ['bin', 1, 230, 230, 1, 1.39],
      // Garden walls on the climb. Leave both mill gates in view.
      ['tree', -1, 326, 356, 11.4, 3.49, 9], ['tree', -1, 370, 376, 5.82, 4.27, 7],
      // T471 and T492. The garden trees start beyond the iron gate.
      ['tree', -1, 503, 510, 7, 3.28, 8.7],
      ['terrace', -1, 516, 542, 2.12, .59],
      ['parapet', 1, 557, 571, 2.34, 1.91], ['fence', 1, 557, 571, 2.34, 1.91],
      ['tree', 1, 564, 571, 6.33, 3.1, 7], ['bin', 1, 563, 563, 1, 1.13],
      // White shutters and clipped paving at the blind wall on Gabrielle.
      ['tree', 1, 673, 692, 8.35, 2.25, 6.2], ['tree', -1, 705, 716, 7.33, 3.86, 8],
      // V700 and CGab1. Tall growth stops with the garden. Only
      // the low greenery on the wall continues down Gabrielle.
      ['parapet', -1, 694, 708, 2.29, 3.34], ['fence', -1, 694, 708, 2.29, 3.34],
      ['bin', -1, 707, 707, 1, 1.02],
      ['tree', 1, 828, 832, 7, 2.04, 8], ['tree', 1, 1367, 1374, 6.58, 2.7, 8],
    ], [
      [210, 237, 1, 1.31, 0x919185, 1.43], [256, 311, -1, 1.15, 0x898475, 1.47],
      [450, 476, 1, .11, 0xe5ae33, -.19],
    ]);
    returns([add, road], [
      [[-66.379, -87.898], [-62.272, -75.432], [0, 3.64, 6.52, 9.41, 12.21, 14.95], 5, 2, [], 4, [], 0], // C54
      [[421.325, 39.568], [423.363, 28.502], [0, 3.37, 6.25, 9.15, 12.05], 4, 0, [], 1, [[1, 0, 0], [1, 3, 3]], 2], // CDre2
      [[404.009, 39.278], [414.262, 43.849], [0, 3.37, 6.25, 9.15, 12.05], 4, 0, [], 1, [[1, 1, 1], [1, 2, 2]], 0], // CDre2
      [[421.787, 55.415], [411.153, 50.688], [0, 3.52, 6.41, 9.15], 4, 2, [1, 2, 1], 2, [], 0], // CDre2
      [[277.749, 9.986], [279.018, 20.64], [0, 3.48, 6.34, 9.36, 12.18, 15.04, 17.85], 4, 32, [1, 2, 2], 0, [], 0], // CAnd
      [[224.292, 55.493], [219.877, 65.557], [0, 3.96, 6.83, 9.48, 12.05], 4, 34, [1, 1, 1, 1], 3, [], 0], // CRav1
      [[219.415, 66.613], [214.751, 77.267], [0, 3.76, 6.63, 9.41, 12.2, 14.95], 5, 0, [], 0, [[1, 1, 3], [3, 0, 4]], 0], // CRav1
    ]);
  },
  sites: [...base.sites.map((mark, i): Sites['sites'][number] => ({
    ...mark,
    // The first bend and its buildings hide both mills at the start.
    // Load them with the surrounding streets, retaining their full
    // 150 m close views and the basilica's separate sight lines.
    reach: i < 2 ? 198 : mark.reach,
    draw(site, y, parts, rings, fronts) {
      mark.draw(site, y, parts, rings, fronts);
      if (i === 2) return lanterns(site);
      if (site.detail < 2) return;
      const [, x, z, w, d, h, foot] = parts[1];
      joinery(site, frame(site, x, y, z, i ? -31.4 : 6.74), w, d, foot, h, i === 1);
      if (i === 1) gate(site, y);
    },
  })), { at: [317.19, -127.4], reach: 124, draw: fountain },
  // Use the same longer surveyed frontage as the house, so the slope
  // cannot lift the cornice or plant boxes off the underlying wall.
  { at: [424.6985, 12.1885], reach: 86, draw: drevet },
  { at: [170.579, 107.3095], reach: 89, draw: abbesses },
  { at: [-46.9, -144.85], reach: 56, draw: courtyard }],
});
