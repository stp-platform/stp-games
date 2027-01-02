import { ETOILE, review, reviewSites } from '../../preview';
import type drawingTools from '../paris-rues-trottoirs';
import { star } from '../../detail/public';
import type { Part } from '../../world';
import { assemble, type Sections } from './layout';
import { planStreets, readStreets, type Sites } from './part';
import { sliced } from './slice';
import { prepareSheet } from './surfaces';

export interface Course {
  readonly ready?: Part;
  /** Even on a rematch, show a playable grid until its actual view is warm. */
  readonly grid?: Part;
  prepare(read: (name: string) => Promise<unknown>): Promise<Part | undefined>;
}

/** One hint per open course. A simple run earns a retry after 120
 * intervals on one sharp step, with the meter's 60 Hz margin. */
function sharpness(): NonNullable<Part['watch']> {
  let protect = false;
  return () => {
    const simple = protect;
    let first = 0, last = 0, count = 0;
    let step = '';
    return {
      allow: !simple,
      sample(r, driving) {
        if (r.level === 'plain' || (r.resolution ?? 1) <= .6) {
          protect = true;
          this.allow = false;
          count = 0;
        } else if (simple && protect && driving && r.settled !== false) {
          const now = performance.now();
          const current = r.level + String(r.resolution);
          if (!count || step !== current || now - last > 34) {
            step = current;
            first = now;
            count = 0;
          } else if (now - last < 4) return; // A second record of the same frame.
          last = now;
          if (++count === 121) {
            protect = now - first > 120 * 17.2;
            count = 0;
          }
        }
      },
    };
  };
}

// The chooser opens every section through the same checked loader as the
// other races. A failed download leaves the course unbuilt for the retry.
export async function course(id: `paris-${string}`, count: number, extra?: { id: string; load: typeof star }): Promise<Course> {
  await prepareSheet();
  let ready: Part | undefined, grid: Part | undefined;
  return {
    get ready() { return ready },
    get grid() { return grid },
    async prepare(read) {
      if (ready) return ready;
      const sections: unknown[] = [];
      for (let i = 0; i < count; i++) {
        const data = await read(id + '-' + i);
        if (data === undefined) return;
        sections.push(data);
      }
      const base = await read(id + '-sites') as Sites | undefined;
      if (!base) return;
      const control = review?.choice?.value === id && review.drawing === undefined;
      const upgrade = control ? undefined : extra?.id === id ? extra.load :
        id !== ETOILE ? async (base: Sites, read: (name: string) => Promise<unknown>) => {
          const tools = await read('paris-rues-trottoirs') as typeof drawingTools | undefined;
          return tools?.optional(id as Parameters<typeof drawingTools.optional>[0]).load(base, read);
        } : review?.etoile === undefined && !review?.drawing ? star : undefined;
      const sites = upgrade ? base : await reviewSites(id, base);
      await sites.prepare?.();
      if (ready) return ready;
      const map = readStreets(assemble(sections as Sections));
      const plain = (await sliced(planStreets(id, map, upgrade ? 'B' : undefined, sites)))!;
      if (ready) return ready;
      if (upgrade) {
        grid = plain;
        plain.watch = sharpness();
        // Only the section reads are shared while in flight. An abandoned
        // grid may leave a suspended survey, never a live modelling task.
        let files: ReturnType<typeof star> | undefined;
        let work: Generator<void, Part> | undefined;
        const fetchDrawing = async () => {
          try { return await upgrade(base, read); }
          finally { files = undefined; }
        };
        function* build(draw: NonNullable<Awaited<typeof files>>) {
          const drawing = yield* draw(map.houses, map.path.length);
          yield;
          return yield* planStreets(id, map, 'B', drawing);
        }
        const refine = async (active?: () => boolean) => {
          if (ready !== plain) return ready;
          try {
            if (!work) {
              const draw = await (files ??= fetchDrawing());
              if (!draw || (active && !active())) return;
              work ??= build(draw);
            }
            const view = await sliced(work, active);
            if (!view || (active && !active())) return;
            return ready = { ...view, circuit: plain.circuit };
          } catch {
            work = undefined;
            return;
          }
        };
        // Concurrent synchronous previews share the whole operation.
        // Live grids retain independent cancellation checks.
        let preview: ReturnType<typeof refine> | undefined;
        plain.refine = active => active ? refine(active) :
          preview ??= refine().finally(() => { preview = undefined; });
      }
      return ready = plain;
    },
  };
}
