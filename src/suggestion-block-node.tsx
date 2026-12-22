import {
  $applyNodeReplacement,
  type DOMExportOutput,
  type EditorConfig,
  ElementNode,
  type NodeKey,
  type SerializedElementNode,
} from 'lexical';
import {
  readSuggestedBlockType,
  type SuggestedBlockType,
} from './suggestion-types.ts';

export type SuggestionBlockData = {
  id: string;
  change: 'insert' | 'replace';
  blockType: SuggestedBlockType;
};

export type SerializedSuggestionBlockNode = SerializedElementNode & {
  suggestionId: string;
  change: 'insert' | 'replace';
  blockType: SuggestedBlockType;
};

function blockClass(blockType: SuggestedBlockType) {
  const base =
    'heroui-suggestion-block relative my-2 rounded-sm border-s-2 border-success/50 bg-success/8 px-2.5 py-1.5 text-foreground';
  switch (blockType) {
    case 'h1':
      return `${base} text-3xl font-semibold leading-tight [font-family:var(--font-heading,var(--font-sans))]`;
    case 'h2':
      return `${base} text-2xl font-semibold leading-tight [font-family:var(--font-heading,var(--font-sans))]`;
    case 'h3':
      return `${base} text-lg font-semibold leading-snug [font-family:var(--font-heading,var(--font-sans))]`;
    case 'h4':
      return `${base} text-base font-semibold leading-7 [font-family:var(--font-heading,var(--font-sans))]`;
    case 'quote':
      return `${base} border-s-4 border-s-success/60 ps-4 text-muted`;
    case 'bullet':
      return `${base} ps-7 before:absolute before:start-3 before:top-1.5 before:content-['•']`;
    case 'number':
      return `${base} ps-7 before:absolute before:start-2 before:top-1.5 before:content-['1.']`;
    case 'check':
      return `${base} ps-7 before:absolute before:start-2 before:top-1.5 before:content-['☐']`;
    default:
      return `${base} text-base leading-7 [font-family:var(--font-heading,var(--font-sans))]`;
  }
}

/** A proposed whole block that is not part of the document until accepted. */
export class SuggestionBlockNode extends ElementNode {
  __id: string;
  __change: 'insert' | 'replace';
  __blockType: SuggestedBlockType;

  static getType(): string {
    return 'heroui-suggestion-block';
  }

  static clone(node: SuggestionBlockNode) {
    return new SuggestionBlockNode(
      {
        id: node.__id,
        change: node.__change,
        blockType: node.__blockType,
      },
      node.__key
    );
  }

  constructor(data: SuggestionBlockData, key?: NodeKey) {
    super(key);
    if (!data.id) throw new TypeError('Missing suggestion id');
    this.__id = data.id;
    this.__change = data.change === 'replace' ? 'replace' : 'insert';
    this.__blockType = readSuggestedBlockType(data.blockType);
  }

  static importJSON(
    serialized: SerializedSuggestionBlockNode
  ): SuggestionBlockNode {
    return new SuggestionBlockNode({
      id: serialized.suggestionId,
      change: serialized.change === 'replace' ? 'replace' : 'insert',
      blockType: readSuggestedBlockType(serialized.blockType),
    }).updateFromJSON(serialized) as SuggestionBlockNode;
  }

  exportJSON(): SerializedSuggestionBlockNode {
    return {
      ...super.exportJSON(),
      type: SuggestionBlockNode.getType(),
      suggestionId: this.__id,
      change: this.__change,
      blockType: this.__blockType,
    };
  }

  getSuggestionId() {
    return this.getLatest().__id;
  }
  getChange() {
    return this.getLatest().__change;
  }
  getBlockType() {
    return this.getLatest().__blockType;
  }

  isInline(): false {
    return false;
  }
  canBeEmpty(): true {
    return true;
  }
  collapseAtStart(): false {
    return false;
  }

  createDOM(_config: EditorConfig): HTMLElement {
    const element = document.createElement('div');
    element.className = blockClass(this.__blockType);
    element.dataset.herouiSuggestionBlock = this.__id;
    element.dataset.suggestionBlockType = this.__blockType;
    element.dataset.suggestionChange = this.__change;
    return element;
  }

  updateDOM(prev: SuggestionBlockNode): boolean {
    return (
      prev.__id !== this.__id ||
      prev.__change !== this.__change ||
      prev.__blockType !== this.__blockType
    );
  }

  exportDOM(): DOMExportOutput {
    const type = this.__blockType;
    if (type === 'bullet' || type === 'number' || type === 'check') {
      const list = document.createElement(type === 'number' ? 'ol' : 'ul');
      const item = document.createElement('li');
      list.appendChild(item);
      return {
        element: list,
        append: (child) => {
          item.appendChild(child);
        },
      };
    }
    const tag =
      type === 'quote' ? 'blockquote' : type === 'paragraph' ? 'p' : type;
    return { element: document.createElement(tag) };
  }
}

export function $isSuggestionBlockNode(
  node: unknown
): node is SuggestionBlockNode {
  return node instanceof SuggestionBlockNode;
}

export function $createSuggestionBlockNode(
  data: SuggestionBlockData
): SuggestionBlockNode {
  return $applyNodeReplacement(new SuggestionBlockNode(data));
}
