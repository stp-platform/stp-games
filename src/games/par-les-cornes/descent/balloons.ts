/** One model for the whole fleet. Six colours, six joints. A new balloon of a colour comes into view only after its predecessor has passed. */
import type { Renderer3D } from '../../../gl3d/types';
import { MEADOW } from '../preDesBallons';
import { ease, frameAt, newFrame, type Track } from '../ribbon';
import { Tailor } from './tailor';

const PAIRS = [
  [0xfb263c, 0xffb20c], [0x00d3d1, 0x066bc5], [0xff316f, 0xae23cd],
  [0x24e7cb, 0x008ec2], [0xff6a00, 0xffda34], [0xff3982, 0x8024cd],
] as const;

// Metres down, across, above the piste at the basket, scale and way. The two hanging over the jump share a plane.
const FLEET = [
  [86, -17, 10, 1.55], [136, 23, 23, 1.9], [234, 16, 16, 1.35], [297, -33, 25, 2],
  [390, 20, 15, 1.65], [452, -19, 18, 1.4], [526, -25, 34, 1.95], [608, 21, 22, 1.5],
  [694, -21, 12, 1.6], [778, 6, 32, 1.6, 1], [877, -22, 10, 1.7, 1], [894, 20, 20, 1.8, 2],
  [982, -27, 25, 2, 2], [1075, 25, 21, 1.65, 1], [1102, 20, 20, 1.45, 2], [1198, -26, 22, 1.8, 1],
  [1294, 23, 13, 1.5, 3], [1370, 16, 20, 1.55, 3], [1456, -23, 14, 1.75, 3], [1519, 24, 19, 1.45, 3],
  [MEADOW.baskets, -8, 15, 1.16, 3], [MEADOW.baskets, 8, 15, 1.16, 3],
  [1678, -26, 10, 1.5, 3], [1726, 23, 17, 1.55, 3], [1818, -19, 16, 1.75, 3], [1870, 25, 29, 1.9, 3],
] as const;

function fleet(few: boolean) {
  const o = new Tailor(), joints = new Float32Array(12 * PAIRS.length);
  const rings = [[.85, 2.6], [2.4, 4.7], [4.1, 7.7], [4.6, 9.7], [4.6, 10], [4.55, 11], [4.5, 11.2], [3.8, 12.9], [2, 14.2], [0, 14.6]];
  for (const [i, [one, two]] of PAIRS.entries()) {
    o.on(i).of('cloth').put();
    // Fluted silk, alternately sunlit and shaded panels, and a wide ivory belt.
    o.net(few ? 10 : 24, rings.length - 1, (u, v) => {
      const at = v * (rings.length - 1), k = Math.min(rings.length - 2, Math.floor(at)), t = at - k, [a, b] = rings[k], [c, d] = rings[k + 1];
      const angle = -u * Math.PI * 2, r = (a + (c - a) * t) * (1 - .026 * Math.cos(angle * (few ? 5 : 12)));
      return [Math.cos(angle) * r, b + (d - b) * t, Math.sin(angle) * r];
    }, (u, v) => v > .4 && v < .62 ? 0xfff8cc : Math.round(u * (few ? 10 : 12)) % 2 ? one : two, false, .32);
    o.of('matte').paint(0x552447).ring(.86, 2.46, .93, 2.7, 8);
    o.paint(0x99451a).box(0, 0, 0, 1.65, 1.2, 1.55);
    o.paint(0x542c2b).box(0, .55, 0, 1.78, .22, 1.68);
    for (const x of [-.68, .68]) for (const z of [-.61, .61]) o.ring(.045, .55, .045, 2.68, 3, 0, x, z);
    if (!few) {
      o.paint(0xffcc51, 'matte', 1).ring(.13, 1.95, .27, 2.75, 6);
      o.paint(0xe99c47).box(0, .15, 0, 1.68, .125, 1.58);
    }
  }
  return { ...o.model(), joints };
}

export function balloons(track: Track) {
  const anchors = FLEET.map(([s, across, high, size, way = 0], i) => {
    const f = frameAt(track.ways[way], s, newFrame());
    return { s, across, high, size, f, joint: (i % PAIRS.length) * 12 };
  });
  const models: ReturnType<typeof fleet>[] = [];
  return (r: Renderer3D, here: number, time: number, low: boolean) => {
    const depth = Number(low), model = models[depth] ??= fleet(low), { joints } = model;
    joints.fill(0);
    for (const { s, across, high, f, size, joint } of anchors) {
      const far = s - here;
      if (far > 260 || far < -16) continue;
      const gate = s === MEADOW.baskets, phase = .071 * s + across, t = r.reducedMotion ? 0 : time;
      const a = across + (gate ? .38 : 3.8) * Math.sin(.43 * t + phase);
      const h = high + (gate ? .6 : 2.4) * Math.sin(.76 * t - phase);
      const lean = .043 * Math.sin(.97 * t + phase), k = size * ease((260 - far) / 60), c = k * Math.cos(lean), b = k * Math.sin(lean);
      joints.set([c, -b, 0, f.x + f.bx * a + f.nx * h, b, c, 0, f.y + f.ny * h, 0, 0, k, f.z + f.bz * a + f.nz * h], joint);
    }
    r.still('balloons', () => model, () => {}, model);
  };
}
