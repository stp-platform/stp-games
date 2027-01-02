import { hex } from '../../../../cities/mason';
import type { Site } from '../../../../cities/street';
import { frame, limestone, recess, row, shade, sides, slate, trim } from '../../parts/streets/architecture';
import { figure } from './tracery';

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

