// Whole survey for the offline study tools only.
import map from './montmartre/map.json' with { type: 'json' };
import rows0 from './montmartre/rows0.json' with { type: 'json' };
import rows1 from './montmartre/rows1.json' with { type: 'json' };
import horizon0 from './montmartre/horizon0.json' with { type: 'json' };
import horizon1 from './montmartre/horizon1.json' with { type: 'json' };
import horizon2 from './montmartre/horizon2.json' with { type: 'json' };
import { survey } from '../survey.ts';

export default survey('montmartre', map, rows0, rows1, horizon0, horizon1, horizon2);
