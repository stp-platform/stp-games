// Whole survey for the offline study tools only.
import map from './iles/map.json' with { type: 'json' };
import rows0 from './iles/rows0.json' with { type: 'json' };
import rows1 from './iles/rows1.json' with { type: 'json' };
import horizon0 from './iles/horizon0.json' with { type: 'json' };
import horizon1 from './iles/horizon1.json' with { type: 'json' };
import horizon2 from './iles/horizon2.json' with { type: 'json' };
import { survey } from '../survey.ts';

export default survey('iles', map, rows0, rows1, horizon0, horizon1, horizon2);
