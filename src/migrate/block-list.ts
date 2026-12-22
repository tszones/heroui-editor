import type { Run } from './inline.ts';
import { type ListEntry, lists } from './list.ts';
import { lineBreak, paragraph, quote } from './nodes.ts';
import type { JsonNode } from './types.ts';

/**
 * Collects blocks in reading order. List items stay flat until a block needs
 * to leave the list, so the list can go on after it with the right number.
 */
export class BlockList {
  readonly blocks: JsonNode[] = [];
  private entries: ListEntry[] = [];
  private counters: number[] = [];

  item(entry: ListEntry) {
    this.entries.push(entry);
  }

  /** Text of the item that was added last, on a new line of the same item. */
  get lastItem(): ListEntry | undefined {
    return this.entries.at(-1);
  }

  add(...blocks: JsonNode[]) {
    if (!blocks.length) return;
    this.pauseList();
    this.blocks.push(...blocks);
  }

  /** Text runs become `make(children)`. Blocks between them stay blocks. */
  runs(runs: Run[], make: (children: JsonNode[]) => JsonNode) {
    if (!runs.length) this.add(make([]));
    for (const run of runs)
      this.add('block' in run ? run.block : make(run.inline));
  }

  endList() {
    this.pauseList();
    this.counters = [];
  }

  private pauseList() {
    this.blocks.push(...lists(this.entries, this.counters));
    this.entries = [];
  }

  /** A quote holds text. Lists, images and tables in it follow as blocks. */
  quote(blocks: readonly JsonNode[], onMoved: (block: JsonNode) => void) {
    let last: JsonNode | undefined;
    for (const block of blocks.length ? blocks : [paragraph([])]) {
      const inline = block.children ?? [];
      if (block.type !== 'paragraph' && block.type !== 'quote') {
        onMoved(block);
        this.add(block);
        last = undefined;
      } else if (last && last.format === block.format)
        last.children?.push(lineBreak(), ...inline);
      else {
        last = { ...quote(inline), format: block.format };
        this.add(last);
      }
    }
  }
}
