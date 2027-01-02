import type { GameContext } from '../../core/contract';
import type { Site } from '../../cities/street';
import { Mason } from '../../cities/mason';
import game from './index';
import type { Course } from './parts/streets/course';
import star from './parts/paris-etoile';
import palace from './parts/paris-opera';
import islands from './parts/paris-iles';
import hill from './parts/paris-montmartre';
import dome from './parts/paris-invalides';

const files = import.meta.glob('./parts/paris-*-*.ts', { import: 'default' });
export const section = (name: string) => files['./parts/' + name + '.ts']();
async function open(course: Course) {
  const part = await course.prepare(section);
  if (!part) throw new Error('Incomplete course');
  // These geometry and driving checks exercise the complete scenery.
  if (!part.refine) return part;
  const detailed = await part.refine();
  if (!detailed) throw new Error('Incomplete drawing');
  return detailed;
}
const choices = [star, palace, islands, hill, dome];
export const [etoile, opera, iles, montmartre, invalides] = await Promise.all(choices.map(open));
export const simpleGrids = choices.map(choice => choice.grid!);

/** An isolated straight link for street and landmark mesh checks. */
export function streetSite(detail: Site['detail'], theme = iles.theme): Site {
  return {
    m: new Mason(), theme, detail, language: 'fr', from: 0, to: 10, glows: [],
    wet: false, road: true, bare: () => false, room: () => 9,
    at: (s, d, y) => [s, y, d], way: () => [1, 0, 0], half: () => 3.205,
    edge: (_, side) => side < 0 ? 3.2 : 3.21,
  };
}

/** Exercise the same public factory as the chooser. */
export function createStreetRace(ctx: GameContext) {
  return game.create(ctx);
}
