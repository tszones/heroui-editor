import {
  $createParagraphNode,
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
import { createLaneDOM } from './region-dom.ts';

export type SplitLane = 'first' | 'second' | 'third';
export type RegionLayout = 'split' | 'columns' | 'card' | 'collapsible';
type SerializedRegions = SerializedElementNode & {
  layout?: RegionLayout;
  open?: boolean;
};

function regionLayout(value: unknown): RegionLayout {
  return value === 'card' || value === 'columns' || value === 'collapsible'
    ? value
    : 'split';
}

export type SerializedSplitLaneNode = SerializedElementNode & {
  lane: SplitLane;
};

/**
 * One lane of a split block. Lanes are regular Lexical elements, so the parent
 * editor keeps a single history, selection model and clipboard.
 */
export class SplitLaneNode extends ElementNode {
  __lane: SplitLane;

  static getType(): string {
    return 'split-lane';
  }

  static clone(node: SplitLaneNode): SplitLaneNode {
    return new SplitLaneNode(node.__lane, node.__key);
  }

  constructor(lane: SplitLane = 'first', key?: NodeKey) {
    super(key);
    this.__lane = lane;
  }

  createDOM(config: EditorConfig): HTMLElement {
    const parent = this.getParent();
    const layout = $isSplitBlockNode(parent) ? parent.getLayout() : 'split';
    return createLaneDOM(config, layout, this.__lane);
  }

  updateDOM(prev: SplitLaneNode): boolean {
    return prev.__lane !== this.__lane;
  }

  static importDOM(): DOMConversionMap {
    const lane = (element: HTMLElement) => {
      const id = element.dataset.splitLane;
      if (
        !element.parentElement?.hasAttribute('data-split') ||
        (id !== 'first' && id !== 'second' && id !== 'third')
      )
        return null;
      return {
        priority: 2 as const,
        conversion: () => ({ node: new SplitLaneNode(id) }),
      };
    };
    return { div: lane, summary: lane };
  }

  static importJSON(serialized: SerializedElementNode): SplitLaneNode {
    const lane = (serialized as { lane?: SplitLane }).lane;
    // No default paragraph here: updateFromJSON appends the stored children.
    return new SplitLaneNode(
      lane === 'second' || lane === 'third' ? lane : 'first'
    ).updateFromJSON(serialized) as SplitLaneNode;
  }

  exportJSON(): SerializedSplitLaneNode {
    return {
      ...super.exportJSON(),
      type: SplitLaneNode.getType(),
      lane: this.__lane,
    };
  }

  canBeEmpty(): false {
    return false;
  }

  collapseAtStart(): false {
    return false;
  }
}

/**
 * Columns, cards and collapsible sections share one selection, history and clipboard.
 */
export class SplitBlockNode extends ElementNode {
  __layout: RegionLayout;
  __open: boolean;

  static getType(): string {
    return 'split';
  }
  static clone(node: SplitBlockNode): SplitBlockNode {
    return new SplitBlockNode(node.__key, node.__layout, node.__open);
  }

  constructor(key?: NodeKey, layout: RegionLayout = 'split', open = true) {
    super(key);
    this.__layout = layout;
    this.__open = open;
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
          node: new SplitBlockNode(undefined, layout, open),
        }),
      };
    };
    return { div: parse, details: parse };
  }

  static importJSON(serialized: SerializedRegions): SplitBlockNode {
    const layout = regionLayout(serialized.layout);
    const open = layout !== 'collapsible' || serialized.open !== false;
    return new SplitBlockNode(undefined, layout, open).updateFromJSON(
      serialized
    );
  }

  exportJSON(): SerializedRegions {
    const json: SerializedRegions = {
      ...super.exportJSON(),
      type: SplitBlockNode.getType(),
    };
    if (this.__layout !== 'split') json.layout = this.__layout;
    if (this.__layout === 'collapsible') json.open = this.__open;
    return json;
  }

  canBeEmpty(): false {
    return false;
  }
}

export function $createSplitLaneNode(lane: SplitLane): SplitLaneNode {
  return new SplitLaneNode(lane).append($createParagraphNode());
}

export function $createSplitBlockNode(
  layout: RegionLayout = 'split'
): SplitBlockNode {
  const block = new SplitBlockNode(undefined, layout).append(
    $createSplitLaneNode('first'),
    $createSplitLaneNode('second')
  );
  if (layout === 'columns') block.append($createSplitLaneNode('third'));
  return block;
}

export function $isSplitLaneNode(
  node: LexicalNode | null | undefined
): node is SplitLaneNode {
  return node instanceof SplitLaneNode;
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
