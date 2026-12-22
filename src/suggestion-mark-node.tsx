import {
  $applyNodeReplacement,
  type DOMExportOutput,
  type EditorConfig,
  ElementNode,
  type NodeKey,
  type SerializedElementNode,
} from 'lexical';
import type { SuggestionChange, SuggestionScope } from './suggestion-types.ts';

export interface SuggestionMarkData {
  id: string;
  change: SuggestionChange;
  scope: SuggestionScope;
  role: 'insert' | 'delete';
}

export type SerializedSuggestionMarkNode = SerializedElementNode & {
  suggestionId: string;
  change: SuggestionChange;
  scope: SuggestionScope;
  role: 'insert' | 'delete';
};

function isChange(value: unknown): value is SuggestionChange {
  return value === 'insert' || value === 'delete' || value === 'replace';
}

function markClass(role: 'insert' | 'delete') {
  const shared =
    'heroui-suggestion-mark rounded-sm px-0.5 text-foreground box-decoration-clone';
  return role === 'delete'
    ? `${shared} bg-danger/8 line-through decoration-danger/60 decoration-1`
    : `${shared} bg-success/10 underline decoration-success/60 decoration-1 underline-offset-2`;
}

/** Pending deletion or insertion text. Markers share a suggestion id. */
export class SuggestionMarkNode extends ElementNode {
  __id: string;
  __change: SuggestionChange;
  __scope: SuggestionScope;
  __role: 'insert' | 'delete';

  static getType(): string {
    return 'heroui-suggestion-mark';
  }

  static clone(node: SuggestionMarkNode) {
    return new SuggestionMarkNode(
      {
        id: node.__id,
        change: node.__change,
        scope: node.__scope,
        role: node.__role,
      },
      node.__key
    );
  }

  constructor(data: SuggestionMarkData, key?: NodeKey) {
    super(key);
    if (!data.id) throw new TypeError('Missing suggestion id');
    this.__id = data.id;
    this.__change = isChange(data.change) ? data.change : 'replace';
    this.__scope = data.scope === 'block' ? 'block' : 'text';
    this.__role = data.role === 'delete' ? 'delete' : 'insert';
  }

  static importJSON(
    serialized: SerializedSuggestionMarkNode
  ): SuggestionMarkNode {
    return new SuggestionMarkNode({
      id: serialized.suggestionId,
      change: isChange(serialized.change) ? serialized.change : 'replace',
      scope: serialized.scope === 'block' ? 'block' : 'text',
      role: serialized.role === 'delete' ? 'delete' : 'insert',
    }).updateFromJSON(serialized) as SuggestionMarkNode;
  }

  exportJSON(): SerializedSuggestionMarkNode {
    return {
      ...super.exportJSON(),
      type: SuggestionMarkNode.getType(),
      suggestionId: this.__id,
      change: this.__change,
      scope: this.__scope,
      role: this.__role,
    };
  }

  getSuggestionId() {
    return this.getLatest().__id;
  }
  getRole() {
    return this.getLatest().__role;
  }
  getChange() {
    return this.getLatest().__change;
  }
  getScope() {
    return this.getLatest().__scope;
  }

  isInline(): true {
    return true;
  }
  canBeEmpty(): false {
    return false;
  }
  collapseAtStart(): false {
    return false;
  }

  createDOM(_config: EditorConfig): HTMLElement {
    const element = document.createElement(
      this.__role === 'delete' ? 'del' : 'ins'
    );
    element.className = markClass(this.__role);
    element.dataset.herouiSuggestionId = this.__id;
    element.dataset.suggestionRole = this.__role;
    element.dataset.suggestionChange = this.__change;
    element.dataset.suggestionScope = this.__scope;
    return element;
  }

  updateDOM(prev: SuggestionMarkNode): boolean {
    return (
      prev.__id !== this.__id ||
      prev.__role !== this.__role ||
      prev.__change !== this.__change ||
      prev.__scope !== this.__scope
    );
  }

  exportDOM(): DOMExportOutput {
    if (this.__role === 'delete') return { element: null };
    return { element: document.createDocumentFragment() };
  }
}

export function $isSuggestionMarkNode(
  node: unknown
): node is SuggestionMarkNode {
  return node instanceof SuggestionMarkNode;
}

export function $createSuggestionMarkNode(
  data: SuggestionMarkData
): SuggestionMarkNode {
  return $applyNodeReplacement(new SuggestionMarkNode(data));
}
