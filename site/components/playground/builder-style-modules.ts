import { use } from 'react';
import type { StyleId } from '../../lib/component-styles.ts';

type StyleModule = Record<string, unknown>;
/** What a style file exports: a component, or a block style. */
export type LoadedStyle = { name: string; value: unknown };

const sources = import.meta.glob<StyleModule>('../../registry/*.tsx');
const loaded = new Map<StyleId, LoadedStyle>();
const loading = new Map<string, Promise<void>>();

async function load(id: StyleId) {
  const module = await sources[`../../registry/${id}.tsx`]?.();
  const entry = Object.entries(module ?? {}).find(
    ([name]) => !name.endsWith('Panel')
  );
  if (entry) loaded.set(id, { name: entry[0], value: entry[1] });
}

/** Loads styles before they are shown, so the editor does not blank out. */
export async function loadStyles(ids: readonly StyleId[]): Promise<void> {
  await Promise.all(ids.map((id) => (loaded.has(id) ? undefined : load(id))));
}

/** Suspends only for a link that already names styles. A failed one is left out. */
export function useStyles(
  ids: readonly StyleId[]
): ReadonlyMap<StyleId, LoadedStyle> {
  if (ids.some((id) => !loaded.has(id))) {
    const key = ids.join();
    let pending = loading.get(key);
    if (!pending) {
      pending = loadStyles(ids).catch(() => undefined);
      loading.set(key, pending);
    }
    use(pending);
  }
  return loaded;
}
