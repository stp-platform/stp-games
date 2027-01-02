import type { Sites } from './part';
import type { Building } from './layout';
import type { Tools } from '../../detail/tools';
import type { FittedSites } from '../../detail/shops';
import { checkSurvey } from '../../detail/validate';
import { survey } from '../../detail/survey';
import { moreStreetDetail, pairedElevation, pairedHorizon, type StreetId } from '../../streetChoices';
import type facades from '../paris-rues-facades';
import type avenues from '../paris-rues-sol';
import type fixtures from '../paris-rues-mobilier';
import type walks from '../paris-rues-trottoirs';

type Section = (name: string) => Promise<unknown>;
type Model = (base: Sites, tools: Tools, landmarks: unknown) => FittedSites;
type Drawing = [
  typeof facades, typeof avenues, typeof fixtures, typeof walks, Model, unknown,
  { id: string; version: number }, unknown[], unknown[], number[][], number[][], number[][],
];

// Only the selected course lists these sections. The shell's part
// reader owns each request, including concurrent attempts and offline hits.
export function optional(id: Exclude<StreetId, 'paris-etoile'>) {
  const names = moreStreetDetail(id);
  return {
    id, names,
    async load(base: Sites, read: Section) {
      const sections = await Promise.all(names.map(name => read(name)));
      if (sections.some(part => !part)) return;
      if (id === 'paris-opera') sections.splice(5, 0, {});
      if (pairedElevation(id)) {
        const [map, fronts] = sections[6] as unknown[];
        sections.splice(6, 1, map, fronts);
      }
      if (pairedHorizon(id)) {
        const [first, second] = sections[9] as number[][][];
        sections.splice(9, 1, first, second);
      }
      const [{ decorate, returns }, { avenues, road }, fixtures, walks, model, landmarks, map, a, b, c, d, e] = sections as Drawing;
      const key = id.slice('paris-'.length);
      const sectors = id === 'paris-iles' ? 11 : id === 'paris-montmartre' ? 6 : id === 'paris-invalides' ? 12 : 10;
      return function* (houses: Building[], length: number) {
        const drawing = survey(key, map, a, b, c, d, e);
        yield* checkSurvey(drawing, houses, length, sectors);
        const fitted = model(base, { ...walks, fixtures, returns, road }, landmarks);
        return decorate(drawing, fitted, avenues, fixtures, key === 'montmartre');
      };
    },
  };
}
