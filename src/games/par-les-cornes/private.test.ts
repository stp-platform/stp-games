import { expect, it } from 'vitest';
import { advance, createRecordingRenderer, createTestContext } from '../../core/testing';
import glacier from './index';
import { recall } from './memory';
import preview from './private';
import { texts } from './texts';

it('keeps the pictured choice private and the glacier first, even for an unknown run', () => {
  const publicRuns = glacier.meta.options!.filter(({ id }) => id === 'piste');
  expect(publicRuns.map(option => option.choices.map(({ value }) => value))).toEqual([['corne-bleue']]);
  expect(preview.meta.options!.filter(({ id }) => id === 'piste')).toHaveLength(1);
  const choice = preview.meta.options!.find(({ id }) => id === 'piste')!;
  expect(choice.default).toBe('corne-bleue');
  expect(choice.choices.map(({ value }) => value)).toEqual(['corne-bleue', 'pre-des-ballons']);
  for (const [game, piste] of [[glacier, 'pre-des-ballons'], [preview, ''], [preview, 'other']] as const) {
    const instance = game.create(createTestContext({ meta: game.meta, options: { piste, niveau: 'vif' } }));
    advance(instance, 125);
    expect(instance.outcome.value).not.toBeNull();
    expect(instance.progress?.value).toMatch(/^2;1;;\d+;;0;;;$/);
    instance.dispose?.();
  }
});

it('finishes the meadow without announcing, changing or counting a glacier record', () => {
  for (const progress of ['', '1;7;9999;9900;9812', '2;8;unknown', '3;8;;3;4;5;6;7;8']) {
    const ctx = createTestContext({ meta: preview.meta, options: { piste: 'pre-des-ballons', niveau: 'vif' } });
    const game = preview.create({ ...ctx, progress });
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
    const ctx = createTestContext({ meta: preview.meta, options: { piste: 'pre-des-ballons', niveau: 'vif' } });
    const game = preview.create({ ...ctx, progress });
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
