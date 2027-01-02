// Full survey for offline research views. A race opens the checked sections.
import map from './opera/map.json' with { type: 'json' };
import rows0 from './opera/rows0.json' with { type: 'json' };
import rows1 from './opera/rows1.json' with { type: 'json' };
import horizon0 from './opera/horizon0.json' with { type: 'json' };
import horizon1 from './opera/horizon1.json' with { type: 'json' };
import horizon2 from './opera/horizon2.json' with { type: 'json' };
import { survey } from '../survey.ts';

export default survey('opera', map, rows0, rows1, horizon0, horizon1, horizon2);
