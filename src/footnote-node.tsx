import {
  $applyNodeReplacement,
  $isElementNode,
  DecoratorNode,
  type DOMConversionMap,
  type DOMExportOutput,
  type EditorConfig,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
  type SerializedLexicalNode,
} from 'lexical';
import { createElement, type JSX, useSyncExternalStore } from 'react';
import { demandStore } from './demand-store.ts';
import { readWithRules } from './html-readers.ts';
import { htmlWriters } from './html-writers.ts';

const refView = demandStore(() => import('./footnote-ref.tsx'));

/** The reference view loads with the first footnote in the document. */
function FootnoteDecoration({
  editor,
  nodeKey,
}: {
  editor: LexicalEditor;
  nodeKey: NodeKey;
}) {
  const state = useSyncExternalStore(
    refView.subscribe,
    refView.read,
    refView.readOnServer
  );
  if (!('module' in state)) return createElement('span');
  return createElement(state.module.FootnoteRef, { editor, nodeKey });
}

/** The number of a footnote in its document. */
export function $footnoteNumberOf(node: LexicalNode): number {
  const root = node.getParents().at(-1);
  if (!root || !$isElementNode(root)) return 1;
  let count = 0;
  let own = 0;
  const visit = (current: LexicalNode) => {
    if (own) return;
    if ($isFootnoteNode(current)) {
      count += 1;
      if (current.is(node)) own = count;
    } else if ($isElementNode(current)) current.getChildren().forEach(visit);
  };
  root.getChildren().forEach(visit);
  return own || 1;
}

export class FootnoteNode extends DecoratorNode<JSX.Element> {
  __note: string;

  static getType(): string {
    return 'footnote';
  }

  static clone(node: FootnoteNode): FootnoteNode {
    return new FootnoteNode(node.__note, node.__key);
  }

  static create(note = ''): FootnoteNode {
    return new FootnoteNode(note);
  }

  constructor(note = '', key?: NodeKey) {
    super(key);
    this.__note = typeof note === 'string' ? note : '';
  }

  static importJSON(
    saved: SerializedLexicalNode & { note?: unknown; text?: unknown }
  ): FootnoteNode {
    const note =
      typeof saved.note === 'string'
        ? saved.note
        : typeof saved.text === 'string'
          ? saved.text
          : '';
    return $createFootnoteNode(note).updateFromJSON(saved);
  }

  exportJSON(): SerializedLexicalNode & { note: string; text: string } {
    return {
      ...super.exportJSON(),
      note: this.getLatest().__note,
      text: this.getTextContent(),
    };
  }

  static importDOM(): DOMConversionMap {
    return readWithRules('footnote', ['sup']);
  }

  exportDOM(): DOMExportOutput {
    if (htmlWriters.footnote) return htmlWriters.footnote(this);
    const element = document.createElement('sup');
    element.dataset.footnote = String($footnoteNumberOf(this));
    element.dataset.note = this.getLatest().__note;
    return { element };
  }

  createDOM(_config: EditorConfig): HTMLElement {
    const element = document.createElement('span');
    element.dataset.footnoteNode = this.__key;
    return element;
  }

  updateDOM(): false {
    return false;
  }

  isInline(): true {
    return true;
  }

  isKeyboardSelectable(): true {
    return true;
  }

  getNote(): string {
    return this.getLatest().__note;
  }

  setNote(note: string): void {
    if (typeof note !== 'string') return;
    if (this.getLatest().__note !== note) this.getWritable().__note = note;
  }

  getTextContent(): string {
    return `[${$footnoteNumberOf(this)}]`;
  }

  decorate(editor: LexicalEditor): JSX.Element {
    return createElement(FootnoteDecoration, {
      editor,
      nodeKey: this.__key,
    });
  }
}

export function $isFootnoteNode(node: unknown): node is FootnoteNode {
  return node instanceof FootnoteNode;
}

export function $createFootnoteNode(note = ''): FootnoteNode {
  return $applyNodeReplacement(new FootnoteNode(note));
}
