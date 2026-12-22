import {
  $applyNodeReplacement,
  DecoratorNode,
  type DOMConversionMap,
  type NodeKey,
  type SerializedLexicalNode,
  type SerializedPartial,
} from 'lexical';
import type { JSX } from 'react';
import { EquationView } from './document-parts-on-demand.tsx';
import type { Equation } from './equation-preview.tsx';

type SerializedEquation = SerializedLexicalNode & Equation;

export class EquationNode extends DecoratorNode<JSX.Element> {
  __latex: string;
  __inline: boolean;
  static getType() {
    return 'equation';
  }
  static clone(node: EquationNode) {
    return new EquationNode(node.__latex, node.__inline, node.__key);
  }
  constructor(latex: string, inline: boolean, key?: NodeKey) {
    super(key);
    if (typeof latex !== 'string' || !latex.trim())
      throw new TypeError('Expected equation source');
    this.__latex = latex;
    this.__inline = inline;
  }
  static importJSON(data: SerializedPartial<SerializedEquation>) {
    return $createEquationNode(
      data.latex ?? '',
      data.inline === true
    ).updateFromJSON(data);
  }
  exportJSON(): SerializedEquation {
    return {
      ...super.exportJSON(),
      latex: this.getTextContent(),
      inline: this.isInline(),
    };
  }
  static importDOM(): DOMConversionMap {
    const parse = (element: HTMLElement) => {
      const latex = element.dataset.equation;
      if (!latex?.trim()) return null;
      return {
        priority: 2 as const,
        conversion: () => ({
          node: $createEquationNode(latex, element.tagName === 'SPAN'),
          after: () => [],
        }),
      };
    };
    return { span: parse, div: parse };
  }
  exportDOM() {
    const element = this.createDOM();
    element.dataset.equation = element.textContent = this.getTextContent();
    return { element };
  }
  getTextContent() {
    return this.getLatest().__latex;
  }
  isInline() {
    return this.__inline;
  }
  createDOM() {
    return document.createElement(this.__inline ? 'span' : 'div');
  }
  updateDOM() {
    return false;
  }
  decorate() {
    return (
      <EquationView
        nodeKey={this.getKey()}
        latex={this.__latex}
        inline={this.__inline}
      />
    );
  }
}

export function $createEquationNode(latex: string, inline = false) {
  return $applyNodeReplacement(new EquationNode(latex, inline));
}
