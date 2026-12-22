import {
  $applyNodeReplacement,
  $createParagraphNode,
  type DOMConversionMap,
  type DOMExportOutput,
  type EditorConfig,
  ElementNode,
  type LexicalNode,
  type NodeKey,
  type SerializedElementNode,
  type SerializedPartial,
  setDOMUnmanaged,
} from 'lexical';
import { type CalloutTone, calloutTone } from './callout-tones.ts';

export type SerializedCalloutNode = SerializedElementNode & {
  tone: CalloutTone;
  /** Icon name. Left out while the icon follows the tone, `none` hides it. */
  icon?: string;
};

const iconName = (value: unknown) =>
  typeof value === 'string' && /^[a-z0-9-]{1,32}$/.test(value) ? value : '';

function slot(element: HTMLElement, name: string): HTMLElement | null {
  return element.querySelector(`:scope > [${name}]`);
}

/**
 * A note set apart from the text. It holds whole blocks, so a list or several
 * paragraphs fit, and the caret stays inside like in a table cell.
 */
export class CalloutNode extends ElementNode {
  __tone: CalloutTone;
  __icon: string;

  static getType(): string {
    return 'callout';
  }

  static clone(node: CalloutNode): CalloutNode {
    return new CalloutNode(node.__tone, node.__icon, node.__key);
  }

  constructor(tone: CalloutTone = 'info', icon = '', key?: NodeKey) {
    super(key);
    this.__tone = tone;
    this.__icon = icon;
  }

  getTone(): CalloutTone {
    return this.getLatest().__tone;
  }

  setTone(tone: CalloutTone): this {
    const self = this.getWritable();
    self.__tone = tone;
    return self;
  }

  /** Chosen icon, or an empty text while it follows the tone. */
  getIcon(): string {
    return this.getLatest().__icon;
  }

  setIcon(icon: string): this {
    const self = this.getWritable();
    self.__icon = iconName(icon);
    return self;
  }

  createDOM(config: EditorConfig): HTMLElement {
    const element = document.createElement('div');
    element.className = config.theme.callout ?? '';
    element.setAttribute('role', 'note');
    element.dataset.callout = this.__tone;
    const head = document.createElement('div');
    head.contentEditable = 'false';
    head.setAttribute('data-callout-head', '');
    setDOMUnmanaged(head, { captureSelection: true });
    const body = document.createElement('div');
    body.setAttribute('data-callout-body', '');
    element.appendChild(head);
    element.appendChild(body);
    return element;
  }

  updateDOM(prev: CalloutNode, element: HTMLElement): boolean {
    if (prev.__tone !== this.__tone) element.dataset.callout = this.__tone;
    return false;
  }

  getDOMSlot(element: HTMLElement) {
    const body = slot(element, 'data-callout-body');
    const base = super.getDOMSlot(element);
    return body ? base.withElement(body) : base;
  }

  static importDOM(): DOMConversionMap {
    return {
      aside: (element: HTMLElement) =>
        element.hasAttribute('data-callout')
          ? {
              priority: 3,
              conversion: () => ({
                node: $createCalloutNode(
                  calloutTone(element.dataset.callout),
                  iconName(element.dataset.calloutIcon)
                ),
              }),
            }
          : null,
    };
  }

  exportDOM(): DOMExportOutput {
    const element = document.createElement('aside');
    element.dataset.callout = this.__tone;
    if (this.__icon) element.dataset.calloutIcon = this.__icon;
    return { element };
  }

  static importJSON(
    serialized: SerializedPartial<SerializedCalloutNode>
  ): CalloutNode {
    return $createCalloutNode(
      calloutTone(serialized.tone),
      iconName(serialized.icon)
    ).updateFromJSON(serialized);
  }

  exportJSON(): SerializedCalloutNode {
    const json: SerializedCalloutNode = {
      ...super.exportJSON(),
      type: CalloutNode.getType(),
      tone: this.__tone,
    };
    if (this.__icon) json.icon = this.__icon;
    return json;
  }

  isShadowRoot(): boolean {
    return true;
  }

  canBeEmpty(): false {
    return false;
  }

  canIndent(): false {
    return false;
  }
}

export function $createCalloutNode(
  tone: CalloutTone = 'info',
  icon = ''
): CalloutNode {
  return $applyNodeReplacement(new CalloutNode(tone, icon));
}

/** A callout with one empty line, ready to type in. */
export function $createEmptyCallout(): CalloutNode {
  return $createCalloutNode().append($createParagraphNode());
}

export function $isCalloutNode(
  node: LexicalNode | null | undefined
): node is CalloutNode {
  return node instanceof CalloutNode;
}
