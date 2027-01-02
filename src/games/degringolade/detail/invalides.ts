import type { Sites } from '../parts/streets/part';
import * as monuments from './grenelle';
import model from './invalidesModel';
import { tools } from './tools';

export default (base: Sites) => model(base, tools, monuments);
