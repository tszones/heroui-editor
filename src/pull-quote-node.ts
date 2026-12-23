import {
  $applyNodeReplacement,
  $createParagraphNode,
  type DOMConversionMap,
  type DOMExportOutput,
  type EditorConfig,
  type ElementFormatType,
  ElementNode,
  type LexicalNode,
  type ParagraphNode,
  type RangeSelection,
  type SerializedElementNode,
  setNodeIndentFromDOM,
} from 'lexical';

/**
 * A pull quote. Same content shape as a quote, but a separate block so the
 * writer can choose the display treatment and Markdown export stays a quote.
 */
export class PullQuoteNode extends ElementNode {
  static getType(): string {
    return 'pull-quote';
  }

  static clone(node: PullQuoteNode): PullQuoteNode {
    return new PullQuoteNode(node.__key);
  }

  createDOM(config: EditorConfig): HTMLElement {
    const element = document.createElement('blockquote');
    element.setAttribute('data-pull-quote', 'true');
    const className = config.theme.pullQuote;
    if (className) element.className = className;
    return element;
  }

  updateDOM(): false {
    return false;
  }

  static importDOM(): DOMConversionMap {
    return {
      blockquote: (element: HTMLElement) =>
        element.hasAttribute('data-pull-quote')
          ? {
              conversion: () => {
                const node = $createPullQuoteNode();
                const { textAlign } = element.style;
                if (textAlign) node.setFormat(textAlign as ElementFormatType);
                setNodeIndentFromDOM(element, node);
                return { node };
              },
              priority: 1,
            }
          : null,
    };
  }

  exportDOM(): DOMExportOutput {
    const element = document.createElement('blockquote');
    element.setAttribute('data-pull-quote', 'true');
    element.style.textAlign = this.getFormatType();
    const indent = this.getIndent();
    if (indent) {
      element.style.paddingInlineStart = `${indent * 40}px`;
      element.setAttribute('data-lexical-indent', String(indent));
    }
    if (!element.getAttribute('style')) element.removeAttribute('style');
    return { element };
  }

  static importJSON(serialized: SerializedElementNode): PullQuoteNode {
    return $createPullQuoteNode().updateFromJSON(serialized);
  }

  exportJSON(): SerializedElementNode {
    return { ...super.exportJSON(), type: PullQuoteNode.getType() };
  }

  /** Enter goes on below the quote, as in an ordinary one. */
  insertNewAfter(_: RangeSelection, restoreSelection = true): ParagraphNode {
    const line = $createParagraphNode();
    line.setDirection(this.getDirection());
    this.insertAfter(line, restoreSelection);
    return line;
  }

  /** Backspace at the start turns it back into a paragraph. */
  collapseAtStart(): true {
    const line = $createParagraphNode().append(...this.getChildren());
    this.replace(line);
    return true;
  }

  canBeEmpty(): true {
    return true;
  }

  isInline(): false {
    return false;
  }
}

export function $createPullQuoteNode(): PullQuoteNode {
  return $applyNodeReplacement(new PullQuoteNode());
}

export function $isPullQuoteNode(
  node: LexicalNode | null | undefined
): node is PullQuoteNode {
  return node instanceof PullQuoteNode;
}
