import { expect, it } from 'vitest';
import { advance, createRecordingRenderer, createTestContext } from '../../core/testing';
import glacier from './index';
import preview from './private';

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
    expect(instance.progress?.value).toMatch(/^1;1;;\d+;$/);
    instance.dispose?.();
  }
});

it('finishes the meadow without announcing, changing or counting a glacier record', () => {
  for (const progress of ['', '1;7;9999;9900;9812', '2;8;unknown']) {
    const ctx = createTestContext({ meta: preview.meta, options: { piste: 'pre-des-ballons', niveau: 'vif' } });
    const game = preview.create({ ...ctx, progress });
    const size = { width: 390, height: 810 };
    game.fit?.({ ...size, wide: false, upright: true, pixels: 1, over: { left: 0, right: 0 } });
    advance(game, 135);
    expect(game.outcome.value?.message).toContain('sur 5');
    expect(game.outcome.value?.message).not.toContain('meilleur temps');
    expect(game.progress?.value).toBe(progress);
    const picture = createRecordingRenderer(size);
    game.render(picture);
    expect(picture.calls.filter(({ method }) => method === 'text').map(({ args }) => args[0]).join(' ')).not.toMatch(/meilleur temps/i);
    game.dispose?.();
  }
});
