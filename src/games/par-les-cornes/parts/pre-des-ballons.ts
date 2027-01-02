import { balloons } from '../descent/balloons';
import { meadowDecor, spring } from '../descent/spring';
import type { CourseRun } from '../index';
import { MEADOW, PRE_DES_BALLONS } from '../preDesBallons';
import { buildTrack, type Track } from '../ribbon';
import { texts } from '../texts';

let built: Track | undefined;
const meadow: CourseRun = {
  track: () => (built ??= buildTrack(PRE_DES_BALLONS)),
  valley: { light: spring, decorate: meadowDecor, sky: balloons },
  tip({ time, riders: [me] }) {
    const { s, air } = me;
    if (me.fall || me.finish !== null) return '';
    if (time < .6) return texts.tips.hold;
    if (time > 1.3 && time < 4) return texts.tips.turn;
    if (s > 118 && s < 185) return texts.tips.bumps;
    if (s > 280 && s < 346 && !air) return texts.tips.lip;
    if (s > 346 && s < 426 && air && me.hang > .8) return texts.tips.figure;
    if (s > MEADOW.fork - 110 && s < MEADOW.fork) return texts.meadowTips.fork;
    if (s > 1240 && s < 1310 && !air && me.gauge > .34 && me.boost <= 0) return texts.tips.blast;
    if (s > MEADOW.first - 90 && s < MEADOW.first) return texts.meadowTips.jump;
    return '';
  },
};

export default meadow;
