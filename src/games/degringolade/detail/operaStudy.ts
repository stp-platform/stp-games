import { model } from './opera';
import { tools } from './tools';
import type { Sites } from '../parts/streets/part';

export default (base: Sites) => model(base, tools);
