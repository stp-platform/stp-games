import type { Sites } from '../parts/streets/part';
import type { Building } from '../parts/streets/layout';
import type { Tools } from '../detail/tools';
import type { FittedSites } from '../detail/shops';
import { survey } from '../detail/survey';
import type facades from './paris-rues-facades';
import type avenues from './paris-rues-sol';
import type fixtures from './paris-rues-mobilier';
import type walks from './paris-rues-trottoirs';

type Section = (name: string) => Promise<unknown>;
type Model = (base: Sites, tools: Tools, landmarks: unknown) => FittedSites;
type Drawing = [
  typeof facades, typeof avenues, typeof fixtures, typeof walks, Model, unknown,
  { id: string; version: number }, unknown[], unknown[], number[][], number[][], number[][],
];

// Only the selected private course lists these sections. The shell's part
// reader owns each request, including concurrent attempts and offline hits.
export function optional(id?: string) {
  if (id !== 'paris-iles' && id !== 'paris-montmartre' && id !== 'paris-invalides') return;
  const shared = ['facades', 'sol', 'mobilier', 'trottoirs'].map(s => 'paris-rues-' + s);
  const local = ['modele', 'monuments', 'plan', 'rues0', 'rues1', 'fond0', 'fond1', 'fond2'];
  const names = [...shared, ...local.map(s => id + '-' + s)];
  return {
    id, names,
    async load(base: Sites, read: Section) {
      const sections = await Promise.all(names.map(name => read(name)));
      if (sections.some(part => !part)) return;
      const [{ decorate, returns, checkSurvey }, avenues, fixtures, walks, model, landmarks, map, a, b, c, d, e] = sections as Drawing;
      const key = id.slice('paris-'.length);
      const sectors = id === 'paris-iles' ? 11 : id === 'paris-montmartre' ? 6 : 12;
      return function* (houses: Building[], length: number) {
        const drawing = survey(key, map, a, b, c, d, e);
        yield* checkSurvey(drawing, houses, length, sectors);
        const fitted = model(base, { ...walks, fixtures, returns }, landmarks);
        return decorate(drawing, fitted, avenues, fixtures, key === 'montmartre');
      };
    },
  };
}
