import type { ListNumbering } from '../list-number-style.ts';
import { element } from './nodes.ts';
import type { BlockLook, JsonNode } from './types.ts';

export interface ListEntry extends BlockLook {
  kind: 'bullet' | 'number' | 'check';
  /** Depth from 0. A jump of more than one level keeps its depth. */
  level: number;
  checked?: boolean;
  /** First number, when the old list says so. */
  start?: number;
  /** How a numbered list counts, when not 1, 2, 3. */
  numbering?: ListNumbering;
  children: JsonNode[];
}

/**
 * Nests a flat run of items. `counters` holds the last number of each level, so
 * a numbered list goes on counting after a bullet or an image.
 */
export function lists(entries: ListEntry[], counters: number[] = []) {
  const build = (from: number, to: number, level: number): JsonNode[] => {
    const out: (JsonNode & { children: JsonNode[] })[] = [];
    let value = 1;
    const open = (entry: ListEntry, start: number) => {
      value = start;
      out.push({
        ...element('list', []),
        children: [],
        listType: entry.kind,
        start,
        tag: entry.kind === 'number' ? 'ol' : 'ul',
        ...(entry.numbering && entry.numbering !== '1'
          ? { $: { numbering: entry.numbering } }
          : {}),
      });
    };
    const append = (children: JsonNode[], entry: BlockLook) => {
      const item: JsonNode = {
        ...element('listitem', children, { ...entry, indent: level }),
        value,
      };
      out.at(-1)?.children.push(item);
      return item;
    };
    for (let i = from; i < to; ) {
      const entry = entries[i];
      if (entry.level > level) {
        let end = i + 1;
        while (end < to && entries[end].level > level) end++;
        if (!out.length) open(entry, 1);
        for (const nested of build(i, end, level + 1)) {
          const wrapper = append([nested], {});
          if (out.at(-1)?.listType === 'check') wrapper.checked = false;
        }
        i = end;
        continue;
      }
      const start = entry.start ?? (counters[level] ?? 0) + 1;
      if (out.at(-1)?.listType !== entry.kind || entry.start !== undefined)
        open(entry, entry.kind === 'number' ? start : 1);
      const item = append(entry.children, entry);
      if (entry.kind === 'check') item.checked = entry.checked === true;
      if (entry.kind === 'number') counters[level] = value;
      counters.length = Math.min(counters.length, level + 1);
      value++;
      i++;
    }
    return out;
  };
  return build(0, entries.length, 0);
}
