import {
  $createParagraphNode,
  type DOMConversionMap,
  type EditorConfig,
  ElementNode,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
  type SerializedElementNode,
} from 'lexical';
import {
  createLaneDOM,
  isLane,
  type RegionLayout,
  type SplitLane,
} from './region-dom.ts';

interface Regions {
  getLayout: () => RegionLayout;
}

const hasLayout = (node: LexicalNode | null): node is LexicalNode & Regions =>
  node !== null && 'getLayout' in node;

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

  createDOM(config: EditorConfig, editor: LexicalEditor): HTMLElement {
    const parent = this.getParent();
    const layout = hasLayout(parent) ? parent.getLayout() : 'split';
    return createLaneDOM(config, editor, layout, this.__lane);
  }

  updateDOM(prev: SplitLaneNode): boolean {
    return prev.__lane !== this.__lane;
  }

  static importDOM(): DOMConversionMap {
    const lane = (element: HTMLElement) => {
      const id = element.dataset.splitLane;
      if (!element.parentElement?.hasAttribute('data-split') || !isLane(id))
        return null;
      return {
        priority: 2 as const,
        conversion: () => ({ node: new SplitLaneNode(id) }),
      };
    };
    return { div: lane, summary: lane };
  }

  static importJSON(serialized: SerializedElementNode): SplitLaneNode {
    const { lane } = serialized as { lane?: string };
    // No default paragraph here: updateFromJSON appends the stored children.
    return new SplitLaneNode(isLane(lane) ? lane : 'first').updateFromJSON(
      serialized
    ) as SplitLaneNode;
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

export function $createSplitLaneNode(lane: SplitLane): SplitLaneNode {
  return new SplitLaneNode(lane).append($createParagraphNode());
}

export function $isSplitLaneNode(
  node: LexicalNode | null | undefined
): node is SplitLaneNode {
  return node instanceof SplitLaneNode;
}
