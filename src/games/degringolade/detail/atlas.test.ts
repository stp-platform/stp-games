import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { createCity } from '../../../cities/city';
import { half, MODEL_FLOATS, type Model } from '../../../cities/engine';
import { Mason } from '../../../cities/mason';
import type { Site } from '../../../cities/street';
import { MATERIALS, MATERIAL_SLOTS, materialIndex } from '../../../gl3d/materials';
import { assemble, type Sections } from '../parts/streets/layout';
import { streets, type Sites } from '../parts/streets/part';
import { section } from '../testStreets';
import { buildTrack } from '../track';
import { detail } from './load';

// Node normally skips UV packing entirely. Exercise the actual canvas sizes,
// tile choices and half-float encoding, leaving only rasterisation to WebGL.
class Canvas {
  constructor(readonly width: number, readonly height: number) {}
  getContext() {
    return new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  }
  transferToImageBitmap() { return { width: this.width, height: this.height } }
}

const materials = new Set(MATERIALS.map(name => half(materialIndex(name))));
const ink = half(-1), leaves = half(-4), edge = half(1);
const sheets = new WeakMap<Mason, ImageBitmap>();
const tile = Mason.prototype.tile;

beforeAll(() => {
  vi.stubGlobal('OffscreenCanvas', Canvas);
  Mason.prototype.tile = function (bitmap, x, y, w, h, cutout) {
    if (sheets.has(this) && sheets.get(this) !== bitmap) throw Error('Two sheets in one draw');
    sheets.set(this, bitmap);
    if (!(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= bitmap.width && y + h <= bitmap.height))
      throw Error(`Invalid tile ${x},${y} + ${w}×${h} in ${bitmap.width}×${bitmap.height}`);
    if (cutout ? bitmap.height !== 1024 || y < 768 : y + h > 768) throw Error('Wrong foliage page');
    tile.call(this, bitmap, x, y, w, h, cutout);
  };
});

afterAll(() => {
  Mason.prototype.tile = tile;
  vi.unstubAllGlobals();
});

for (const id of ['etoile', 'opera', 'iles', 'montmartre', 'invalides']) {
  it(`binds every ${id} UV to its own sheet and reserves -4 for leaf silhouettes`, async () => {
    const name = `paris-${id}` as const;
    const blocks = id === 'montmartre' ? [0, 1, 2] : [0, 1];
    const packet = assemble(await Promise.all(blocks.map(i => section(name + '-' + i))) as Sections);
    const drawing = await detail(id, await section(name + '-sites') as Sites);
    await drawing.prepare?.();
    const { place, theme, circuit } = streets(name, packet, 'B', drawing);
    const city = createCity(place, theme, buildTrack(circuit));
    const pages = new Set<number>();
    const check = ({ atlas, vertices, indices }: Model) => {
      if (atlas && (atlas.width > 2048 || atlas.height > 2048)) throw Error('Oversize atlas');
      const raw = new Uint16Array(vertices.buffer, vertices.byteOffset, vertices.length * 2);
      const stride = MODEL_FLOATS * 2;
      for (let k = 0; k < raw.length; k += stride) {
        const material = raw[k + 12], page = raw[k + 19];
        if (!materials.has(material) || material >= half(MATERIAL_SLOTS)) throw Error('Unknown city material');
        pages.add(page);
        if (page === 0) continue;
        if (!atlas || (page !== ink && page !== leaves)) throw Error('Unbound or unknown city page');
        if (raw[k + 16] > edge || raw[k + 17] > edge || raw[k + 18] !== 0) throw Error('Invalid packed UV');
      }
      for (let i = 0; i < indices.length; i += 3) {
        const page = raw[indices[i] * stride + 19];
        if (raw[indices[i + 1] * stride + 19] !== page || raw[indices[i + 2] * stride + 19] !== page)
          throw Error('Interpolated page number');
      }
    };
    for (const level of [0, 1, 2, 3] as const) {
      for (let i = 0; i < city.count; i++) check(city.build(i, level).model);
      const make = (): Site => ({ m: new Mason(), detail: level, glows: [], theme } as Site);
      for (const { name, x, y, z } of place.landmarks) {
        const site = make();
        place.monuments[name](site, [x, y, z]);
        check(site.m.model());
      }
      const far = make();
      place.far?.(far);
      check(far.m.model());
    }
    expect(pages).toEqual(new Set([0, ink, leaves]));
  });
}
