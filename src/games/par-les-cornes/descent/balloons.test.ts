import { expect, it } from 'vitest';
import type { Renderer3D } from '../../../gl3d/types';
import { MEADOW, PRE_DES_BALLONS } from '../preDesBallons';
import { buildTrack, frameAt, newFrame } from '../ribbon';
import { balloons } from './balloons';

it('keeps both baskets astride the flight in one moving mesh, steady with motion reduced', () => {
  const track = buildTrack(PRE_DES_BALLONS), sky = balloons(track);
  const f = frameAt(track.ways.at(-1)!, MEADOW.baskets, newFrame());
  const positions = (time: number, low: boolean, reducedMotion: boolean) => {
    const gates: number[][] = [];
    let calls = 0;
    sky({
      reducedMotion,
      still(_name: string, bake: () => { joints: Float32Array }) {
        calls++;
        const { joints } = bake();
        for (let i = 0; i < joints.length; i += 12) {
          const x = joints[i + 3] - f.x, y = joints[i + 7] - f.y, z = joints[i + 11] - f.z;
          if (Math.abs(x * f.tx + y * f.ty + z * f.tz) > .1) continue;
          gates.push([x * f.bx + z * f.bz, x * f.nx + y * f.ny + z * f.nz]);
        }
      },
    } as unknown as Renderer3D, MEADOW.second, time, low);
    expect(calls).toBe(1);
    expect(gates).toHaveLength(2);
    gates.sort(([a], [b]) => a - b);
    expect(gates[0][0]).toBeLessThan(-7);
    expect(gates[1][0]).toBeGreaterThan(7);
    for (const [, height] of gates) expect(Math.abs(height - 15)).toBeLessThan(1);
    return gates;
  };
  for (const low of [true, false]) {
    expect(positions(0, low, false)).not.toEqual(positions(3, low, false));
    expect(positions(0, low, true)).toEqual(positions(3, low, true));
  }
});
