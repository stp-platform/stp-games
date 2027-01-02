import type { Sites } from '../parts/streets/part';
import * as monuments from './iles/cathedral';
import * as quays from './iles/quays';
import model from './ilesModel';
import { tools } from './tools';

export default (base: Sites) => model(base, tools, { ...monuments, ...quays });
