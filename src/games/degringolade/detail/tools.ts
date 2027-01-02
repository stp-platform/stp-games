import { fixtures } from './fixtures';
import { returns } from './returns';
import { walks } from './walks';

// The complete study uses the same kit as the separately loaded sections.
export const tools = { ...walks, fixtures, returns };
export type Tools = typeof tools;
