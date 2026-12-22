import {
  $getNodeByKey,
  type DOMConversionMap,
  type EditorConfig,
  ElementNode,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
  type SerializedElementNode,
} from 'lexical';
import {
  laneCount,
  laneIds,
  type RegionLayout,
  regionLayout,
} from './region-dom.ts';
import {
  $createSplitLaneNode,
  $isSplitLaneNode,
  type SplitLaneNode,
} from './split-lane.ts';

export type { RegionLayout, SplitLane } from './region-dom.ts';
export {
  $createSplitLaneNode,
  $isSplitLaneNode,
  type SerializedSplitLaneNode,
  SplitLaneNode,
} from './split-lane.ts';

type SerializedRegions = SerializedElementNode & {
  layout?: RegionLayout;
  open?: boolean;
  /** Left out when the layout has its usual number of columns. */
  lanes?: number;
};

/**
 * Columns, cards and collapsible sections share one selection, history and clipboard.
 */
export class SplitBlockNode extends ElementNode {
  __layout: RegionLayout;
  __open: boolean;
  __lanes: number;

  static getType(): string {
    return 'split';
  }
  static clone(node: SplitBlockNode): SplitBlockNode {
    return new SplitBlockNode(
      node.__key,
      node.__layout,
      node.__open,
      node.__lanes
    );
  }

  constructor(
    key?: NodeKey,
    layout: RegionLayout = 'split',
    open = true,
    lanes?: unknown
  ) {
    super(key);
    this.__layout = layout;
    this.__open = open;
    this.__lanes = laneCount(layout, lanes);
  }
  getLayout() {
    return this.getLatest().__layout;
  }
  isOpen() {
    return this.getLatest().__open;
  }
  setOpen(open: boolean) {
    this.getWritable().__open = open;
  }
  /** How many lanes the block keeps, also when their text is deleted. */
  getLaneCount() {
    return this.getLatest().__lanes;
  }
  setLaneCount(lanes: number) {
    this.getWritable().__lanes = laneCount(this.getLayout(), lanes);
  }

  createDOM(config: EditorConfig, editor: LexicalEditor): HTMLElement {
    const { element } = this.exportDOM();
    element.className =
      config.theme[this.__layout] ?? 'my-4 rounded-lg border border-separator';
    if (element instanceof HTMLDetailsElement) {
      const key = this.getKey();
      element.addEventListener('toggle', () => {
        if (!editor.isEditable() || !element.isConnected) return;
        editor.update(
          () => {
            const block = $getNodeByKey(key);
            if (!$isSplitBlockNode(block) || block.isOpen() === element.open)
              return;
            if (!element.open) block.getFirstChild()?.selectEnd();
            block.setOpen(element.open);
          },
          { tag: HISTORY_PUSH_TAG }
        );
      });
    }
    return element;
  }

  updateDOM(prev: SplitBlockNode, element: HTMLElement): boolean {
    if (prev.__layout !== this.__layout) return true;
    if (element instanceof HTMLDetailsElement && prev.__open !== this.__open)
      element.open = this.__open;
    return false;
  }
  exportDOM() {
    const element = document.createElement(
      this.__layout === 'collapsible' ? 'details' : 'div'
    );
    element.dataset.split = this.__layout === 'split' ? 'true' : this.__layout;
    if (this.__lanes !== laneCount(this.__layout))
      element.dataset.lanes = String(this.__lanes);
    if (element instanceof HTMLDetailsElement) element.open = this.__open;
    return { element };
  }
  static importDOM(): DOMConversionMap {
    const parse = (element: HTMLElement) => {
      if (!element.hasAttribute('data-split')) return null;
      const layout = regionLayout(element.dataset.split);
      const open = layout !== 'collapsible' || element.hasAttribute('open');
      return {
        priority: 2 as const,
        conversion: () => ({
          node: new SplitBlockNode(
            undefined,
            layout,
            open,
            Number(element.dataset.lanes)
          ),
        }),
      };
    };
    return { div: parse, details: parse };
  }

  static importJSON(serialized: SerializedRegions): SplitBlockNode {
    const layout = regionLayout(serialized.layout);
    const open = layout !== 'collapsible' || serialized.open !== false;
    return new SplitBlockNode(
      undefined,
      layout,
      open,
      serialized.lanes
    ).updateFromJSON(serialized);
  }

  exportJSON(): SerializedRegions {
    const json: SerializedRegions = {
      ...super.exportJSON(),
      type: SplitBlockNode.getType(),
    };
    if (this.__layout !== 'split') json.layout = this.__layout;
    if (this.__layout === 'collapsible') json.open = this.__open;
    if (this.__lanes !== laneCount(this.__layout)) json.lanes = this.__lanes;
    return json;
  }

  canBeEmpty(): false {
    return false;
  }
}

export function $createSplitBlockNode(
  layout: RegionLayout = 'split'
): SplitBlockNode {
  const block = new SplitBlockNode(undefined, layout);
  const ids = laneIds.slice(0, block.getLaneCount());
  return block.append(...ids.map($createSplitLaneNode));
}

export function $isSplitBlockNode(
  node: LexicalNode | null | undefined
): node is SplitBlockNode {
  return node instanceof SplitBlockNode;
}

export function $splitLanes(block: SplitBlockNode): SplitLaneNode[] {
  return block.getChildren().filter($isSplitLaneNode);
}

/** Reads the first two lanes. Use $splitLanes to visit every column. */
export function $splitLaneText(block: SplitBlockNode): [string, string] {
  const lanes = $splitLanes(block);
  const text = (lane?: SplitLaneNode) => lane?.getTextContent() ?? '';
  return [text(lanes[0]), text(lanes[1])];
}
