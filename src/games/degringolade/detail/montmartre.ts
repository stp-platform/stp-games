import type { Sites } from '../parts/streets/part';
import * as monuments from './maistre';
import model from './montmartreModel';
import { tools } from './tools';

export default (base: Sites) => model(base, tools, monuments);
