/** Explicit opt-in for the private ski page. The catalogue imports index.ts and has no route to this module. */
import type { GameModule } from '../../core/contract';
import { spoken } from '../../core/i18n';
import { worded } from '../../core/words';
import { balloons } from './descent/balloons';
import { meadowDecor, spring } from './descent/spring';
import game, { descent, firstCourse, type TrialRun } from './index';
import { MEADOW, PRE_DES_BALLONS } from './preDesBallons';
import { buildTrack, type Track } from './ribbon';
import { texts } from './texts';

const words = spoken({
  fr: { first: 'La Corne bleue', second: 'Le pré des ballons', fork: 'Crête à gauche, bosses à droite', jump: 'Double saut entre les nacelles !' },
  en: { first: 'The Blue Horn', second: 'Balloon Meadow', fork: 'Crest left, bumps right', jump: 'Double jump between the baskets!' },
});

let built: Track | undefined;
const meadow: TrialRun = {
  track: () => (built ??= buildTrack(PRE_DES_BALLONS)),
  valley: { light: spring, decorate: meadowDecor, sky: balloons },
  tip({ time, riders: [me] }) {
    const { s, air } = me;
    if (me.fall || me.finish !== null) return '';
    if (time < .6) return worded(texts.tips.hold);
    if (time > 1.3 && time < 4) return worded(texts.tips.turn);
    if (s > 118 && s < 185) return worded(texts.tips.bumps);
    if (s > 280 && s < 346 && !air) return worded(texts.tips.lip);
    if (s > 346 && s < 426 && air && me.hang > .8) return worded(texts.tips.figure);
    if (s > MEADOW.fork - 110 && s < MEADOW.fork) return words.fork;
    if (s > 1240 && s < 1310 && !air && me.gauge > .34 && me.boost <= 0) return worded(texts.tips.blast);
    if (s > MEADOW.first - 90 && s < MEADOW.first) return words.jump;
    return '';
  },
};

export const runs = [
  { value: firstCourse, label: words.first },
  { value: PRE_DES_BALLONS.id, label: words.second },
];

const preview: GameModule = {
  ...game,
  meta: {
    ...game.meta,
    options: game.meta.options!.map(option => option.id === 'piste' ? { ...option, choices: runs } : option),
  },
  create: (ctx) => descent(ctx, ctx.options.piste === PRE_DES_BALLONS.id ? meadow : undefined),
};
export default preview;
