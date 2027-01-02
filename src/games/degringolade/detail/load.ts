/// <reference types="vite/client" />
import type { Sites } from '../parts/streets/part';
import { decorate, type Elevations } from './stone';

// Whole surveys for offline comparisons and the direct studies. The
// review races open their individual sections through course.prepare.
const drawings = import.meta.glob<Elevations>('./data/*.{json,ts}', { import: 'default' });
const models = import.meta.glob<(base: Sites) => Sites>('./{etoile,operaStudy,iles,montmartre,invalides}.ts', { import: 'default' });

export async function detail(id: string, base: Sites): Promise<Sites> {
  const [data, sculpt] = await Promise.all([drawings['./data/' + id + '.ts']?.(), models['./' + (id === 'opera' ? 'operaStudy' : id) + '.ts']?.()]);
  const sites = sculpt ? sculpt(base) : base;
  if (!data) return sites;
  if (data.id !== id || data.version !== 1) throw Error('Invalid street drawing');
  return decorate(data, sites);
}
