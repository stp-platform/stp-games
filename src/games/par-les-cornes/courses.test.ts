import { expect, it } from 'vitest';
import { advance, createRecordingRenderer, createTestContext } from '../../core/testing';
import { withParts } from '../../core/parts';
import glacier from './index';
import { recall } from './memory';
import meadow from './parts/pre-des-ballons';

const publicGame = withParts(glacier, () => meadow);
import { texts } from './texts';

it('offers both public runs and defaults to the glacier for an unknown run', () => {
  const choice = publicGame.meta.options!.find(({ id }) => id === 'piste')!;
  expect(choice.default).toBe('corne-bleue');
  expect(choice.choices.map(({ value }) => value)).toEqual(['corne-bleue', 'pre-des-ballons']);
  for (const [game, piste] of [[publicGame, ''], [publicGame, 'other']] as const) {
    const instance = game.create(createTestContext({ meta: game.meta, options: { piste, niveau: 'vif' } }));
    advance(instance, 125);
    expect(instance.outcome.value).not.toBeNull();
    expect(instance.progress?.value).toMatch(/^2;1;;\d+;;0;;;$/);
    instance.dispose?.();
  }
});

it('finishes the meadow without announcing, changing or counting a glacier record', () => {
  for (const progress of ['', '1;7;9999;9900;9812', '2;8;unknown', '3;8;;3;4;5;6;7;8']) {
    const ctx = createTestContext({ meta: publicGame.meta, options: { piste: 'pre-des-ballons', niveau: 'vif' } });
    const game = publicGame.create({ ...ctx, progress });
    const size = { width: 390, height: 810 };
    game.fit?.({ ...size, wide: false, upright: true, pixels: 1, over: { left: 0, right: 0 } });
    advance(game, 30);
    expect(game.progress?.value).toBe(progress);
    advance(game, 105);
    expect(game.outcome.value?.message).toContain('sur 5');
    expect(game.outcome.value?.message).not.toContain('meilleur temps');
    const saved = game.progress!.value;
    if (recall(progress).sealed) expect(saved).toBe(progress);
    else {
      expect(saved).toMatch(progress ? /^2;7;9999;9900;9812;1;;\d+;$/ : /^2;0;;;;1;;\d+;$/);
      expect(recall(saved).meadow.best.vif).toBeGreaterThan(3000);
      expect(glacier.kept!(saved)).toBe(glacier.kept!(progress));
    }
    const picture = createRecordingRenderer(size);
    game.render(picture);
    expect(picture.calls.filter(({ method }) => method === 'text').map(({ args }) => args[0]).join(' ')).not.toMatch(/meilleur temps/i);
    game.dispose?.();
  }
});

it('compares a meadow finish only with the previous meadow time at this level', () => {
  for (const improves of [true, false]) {
    const progress = `2;9;6450;7280;6973;3;7950;${improves ? 99999 : 5000};6770`;
    const ctx = createTestContext({ meta: publicGame.meta, options: { piste: 'pre-des-ballons', niveau: 'vif' } });
    const game = publicGame.create({ ...ctx, progress });
    advance(game, 135);
    const saved = game.progress!.value;
    expect(saved).toMatch(/^2;9;6450;7280;6973;4;7950;\d+;6770$/);
    const time = recall(saved).meadow.best.vif!;
    const picture = createRecordingRenderer({ width: 390, height: 620 });
    game.render(picture);
    if (improves) {
      expect(time).toBeLessThan(99999);
      expect(game.outcome.value?.message).toContain(texts.record);
      expect(picture.texts()).toContain(texts.record);
    } else {
      expect(time).toBe(5000);
      expect(game.outcome.value?.message).not.toContain(texts.record);
      expect(picture.texts()).toContain(texts.best(texts.clock(50)));
    }
    game.dispose?.();
  }
});

it('gives no first-race help to a player whose saved results cannot be read', () => {
  const end = (progress: string): string | undefined => {
    const game = publicGame.create({ ...createTestContext({ meta: publicGame.meta, options: { piste: 'corne-bleue', niveau: 'feroce' } }), progress });
    advance(game, 125);
    return game.outcome.value?.message;
  };
  expect(end('3;8;;3;4;5;6;7;8')).toBe(end('1;5;;;'));
  expect(end('3;8;;3;4;5;6;7;8')).not.toBe(end(''));
});
