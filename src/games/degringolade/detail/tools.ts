import { fixtures } from './fixtures';
import { returns } from './returns';
import { walks } from './walks';

// The complete study uses the same kit as the separately loaded sections.
import { road } from './road';

export const tools = { ...walks, fixtures, returns, road };
export type Tools = typeof tools;
