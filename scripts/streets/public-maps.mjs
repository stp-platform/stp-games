// Export the same adapted ODbL data the course and its optional sections read.
import { readFileSync, writeFileSync } from 'node:fs';
import { assemble, unpack } from '../../src/games/degringolade/parts/streets/layout.ts';
import { survey } from '../../src/games/degringolade/detail/survey.ts';

const roots = {
  opera: [2.332, 48.866],
  iles: [2.3508, 48.8538],
  montmartre: [2.334791, 48.8858272],
  invalides: [2.3125, 48.8585],
};
const game = new URL('../../src/games/degringolade/', import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, game), 'utf8'));
// The same local WGS84 linearisation used by the road surveys.
function projection(latitude) {
  const lat = latitude * Math.PI / 180;
  const e2 = 0.00669437999014;
  const s = 1 - e2 * Math.sin(lat) ** 2;
  const degree = Math.PI / 180 * 6378137;
  return [degree * Math.cos(lat) / Math.sqrt(s), degree * (1 - e2) / s ** 1.5];
}

const out = (file, data) => writeFileSync(new URL(file, import.meta.url), fields(data) + '\n');

function fields(object, indent = '') {
  const pad = indent + '  ';
  return '{\n' + Object.entries(object).map(([key, value]) => {
    const items = key === 'detail' ? fields(value, pad) : Array.isArray(value) && value.length
      ? '[\n' + pad + '  ' + value.map(item => JSON.stringify(item)).join(',\n' + pad + '  ') + '\n' + pad + ']'
      : JSON.stringify(value);
    return pad + JSON.stringify(key) + ': ' + items;
  }).join(',\n') + '\n' + indent + '}';
}

for (const [key, origin] of Object.entries(roots)) {
  const count = key === 'montmartre' ? 3 : 2;
  const base = name => read('parts/streets/data/' + key + name + '.json');
  const detailFile = name => 'detail/data/' + key + '/' + name + '.json';
  const model = name => read(detailFile(name));
  const geometry = unpack(assemble(Array.from({length: count}, (_, i) => base(i))));
  const detail = survey(key, model('map'), model('rows0'), model('rows1'),
    model('horizon0'), model('horizon1'), model('horizon2'));
  const metresPerDegree = key === 'opera' ? [73369, 111208] : key === 'montmartre'
    ? [73338.89540427338, 111207.52536597187] : projection(origin[1]);
  out(key + '.json', {
    attribution: '© OpenStreetMap contributors',
    source: 'https://www.openstreetmap.org/copyright',
    licence: 'https://opendatacommons.org/licenses/odbl/1-0/',
    origin, metresPerDegree, ...geometry, ...base('Sites'), detail,
  });
  console.log(key, detail.sectors, detail.lap);
}
