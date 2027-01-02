import { expect, it } from 'vitest';
import { LANGUAGES, PHONE, SHOTS, pixelSize, plan, pngSize } from './android-shots.mjs';
import { READY } from '../src/games/flipper/tables/ready';
import { RIDER_IDS } from '../src/games/par-les-cornes/riders';

const games = [{ id: 'flipper' }, { id: 'degringolade' }, { id: 'par-les-cornes' }];

it('plans six pictures per game, in both languages, on a portrait phone of 1080 x 1920', () => {
  expect(pixelSize(PHONE)).toEqual({ width: 1080, height: 1920 });
  const shots = plan(games) as { id: string; language: string; file: string }[];
  expect(shots).toHaveLength(games.length * LANGUAGES.length * SHOTS);
  expect(shots.filter((shot) => shot.id === 'flipper' && shot.language === 'fr').map((shot) => shot.file)).toEqual(
    [1, 2, 3, 4, 5, 6].map((n) => `android/store/flipper/phone-${n}-fr.png`),
  );
  expect(shots.filter((shot) => shot.id === 'flipper' && shot.language === 'en').map((shot) => shot.file)).toEqual(
    [1, 2, 3, 4, 5, 6].map((n) => `android/store/flipper/phone-${n}-en.png`),
  );
  expect(new Set(shots.map((shot) => shot.file)).size).toBe(shots.length); // no two pictures share a file
});

it('uses different tables, circuits and ski riders', () => {
  const shots = plan(games).filter((shot) => shot.language === 'fr');
  expect(new Set(shots.filter(({ id }) => id === 'flipper').map(({ options }) => options.table)).size).toBe(5);
  expect(READY).toHaveLength(10);
  expect(shots.filter(({ id }) => id === 'flipper').every(({ options }) => READY.some(({ value }) => value === options.table))).toBe(true);
  const karts = shots.filter(({ id }) => id === 'degringolade');
  expect(new Set(karts.map(({ options }) => options.circuit)).size).toBe(4);
  expect(new Set(karts.map(({ options }) => options.bolide))).toEqual(new Set(['frelon', 'bulldog', 'lame', 'comete']));
  const ski = shots.filter(({ id }) => id === 'par-les-cornes');
  expect(new Set(ski.map(({ options }) => options.qui))).toEqual(new Set(RIDER_IDS));
  expect(new Set(ski.map(({ options }) => options.niveau))).toEqual(new Set(['tranquille', 'vif', 'feroce']));
});

it('uses chooser shots for paid tables in the billing-enabled trial', () => {
  expect(plan(games).some(shot => shot.locked || shot.billing)).toBe(false);
  const enabled = plan(games, true);
  for (const [language] of LANGUAGES) {
    const shots = enabled.filter(shot => shot.id === 'flipper' && shot.language === language);
    expect(shots).toHaveLength(SHOTS);
    expect(shots.every(shot => shot.billing)).toBe(true);
    expect(shots.filter(shot => shot.locked).map(shot => shot.options.table))
      .toEqual(['livre-de-la-jungle', 'belle-au-bois-dormant', 'thesee-et-le-minotaure']);
  }
  expect(enabled.filter(shot => shot.id !== 'flipper').some(shot => shot.locked || shot.billing)).toBe(false);
});

it('reads the size of a PNG header and refuses what is not a PNG', () => {
  const header = Buffer.alloc(24);
  header.writeUInt32BE(0x89504e47, 0);
  header.writeUInt32BE(1080, 16);
  header.writeUInt32BE(1920, 20);
  expect(pngSize(header)).toEqual({ width: 1080, height: 1920 });
  expect(() => pngSize(Buffer.from('not a png'))).toThrow('not a PNG');
  expect(() => pngSize(Buffer.alloc(10))).toThrow('not a PNG');
});
