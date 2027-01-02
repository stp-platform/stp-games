// Whole survey for the offline study tools only.
import map from './invalides/map.json' with { type: 'json' };
import rows0 from './invalides/rows0.json' with { type: 'json' };
import rows1 from './invalides/rows1.json' with { type: 'json' };
import horizon0 from './invalides/horizon0.json' with { type: 'json' };
import horizon1 from './invalides/horizon1.json' with { type: 'json' };
import horizon2 from './invalides/horizon2.json' with { type: 'json' };
import { survey } from '../survey.ts';

export default survey('invalides', map, rows0, rows1, horizon0, horizon1, horizon2);
