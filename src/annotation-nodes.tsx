import {
  $applyNodeReplacement,
  DecoratorNode,
  type DOMConversionMap,
  type NodeKey,
  type SerializedLexicalNode,
} from 'lexical';
import type { JSX } from 'react';
import {
  type Feedback,
  feedbackText,
  type Ruby,
  readFeedback,
  rubyLanguage,
} from './annotations.ts';
import { AnnotationView } from './document-parts-on-demand.tsx';

export class RubyNode extends DecoratorNode<JSX.Element> {
  __data: Ruby;
  static getType() {
    return 'ruby';
  }
  static clone(node: RubyNode) {
    return new RubyNode(node.__data.text, node.__data.reading, node.__key);
  }
  constructor(text: string, reading: string, key?: NodeKey) {
    super(key);
    if (
      typeof text !== 'string' ||
      typeof reading !== 'string' ||
      !text.trim() ||
      !reading.trim()
    )
      throw new TypeError('Missing text or reading');
    this.__data = { kind: 'ruby', text, reading };
  }
  static importJSON(
    data: SerializedLexicalNode & Pick<Ruby, 'text' | 'reading'>
  ) {
    return $createRubyNode(data.text, data.reading).updateFromJSON(data);
  }
  exportJSON() {
    const { text, reading } = this.getLatest().__data;
    return { ...super.exportJSON(), text, reading };
  }
  getTextContent() {
    return this.getLatest().__data.text;
  }
  isInline() {
    return true;
  }
  createDOM() {
    return document.createElement('span');
  }
  updateDOM() {
    return false;
  }
  static importDOM(): DOMConversionMap {
    return {
      ruby: (element) => {
        const copy = element.cloneNode(true) as HTMLElement;
        const readings = copy.querySelectorAll('rt');
        if (readings.length !== 1) return null;
        const reading = readings[0].textContent;
        for (const child of copy.querySelectorAll('rt,rp')) child.remove();
        const text = copy.textContent;
        if (!text?.trim() || !reading?.trim()) return null;
        return {
          priority: 2,
          conversion: () => ({
            node: $createRubyNode(text, reading),
            after: () => [],
          }),
        };
      },
    };
  }
  exportDOM() {
    const element = document.createElement('ruby');
    const rt = document.createElement('rt');
    const { text, reading } = this.getLatest().__data;
    rt.textContent = reading;
    element.textContent = text;
    element.appendChild(rt);
    const language = rubyLanguage(reading);
    if (language) element.lang = language;
    return { element };
  }
  decorate() {
    return <AnnotationView nodeKey={this.getKey()} item={this.__data} />;
  }
}

export function $createRubyNode(text: string, reading: string) {
  return $applyNodeReplacement(new RubyNode(text, reading));
}

/** Votes and star ratings belong to the document. No user identities or remote tallies. */
export class FeedbackNode extends DecoratorNode<JSX.Element> {
  __data: Feedback;
  static getType() {
    return 'feedback';
  }
  static clone(node: FeedbackNode) {
    return new FeedbackNode(node.__data, node.__key);
  }
  constructor(input: Feedback, key?: NodeKey) {
    super(key);
    const data = readFeedback(input);
    if (!data) throw new TypeError('Invalid poll or review');
    this.__data = data;
  }
  static importJSON(data: SerializedLexicalNode & { feedback: Feedback }) {
    return $createFeedbackNode(data.feedback).updateFromJSON(data);
  }
  exportJSON() {
    return { ...super.exportJSON(), feedback: this.getLatest().__data };
  }
  getTextContent() {
    return feedbackText(this.getLatest().__data);
  }
  isInline() {
    return false;
  }
  createDOM() {
    return document.createElement('figure');
  }
  updateDOM() {
    return false;
  }
  setFeedback(value: Feedback) {
    const data = readFeedback(value);
    if (data) this.getWritable().__data = data;
  }
  static importDOM(): DOMConversionMap {
    return {
      figure: (element) => {
        const raw = element.dataset.feedback;
        if (!raw) return null;
        try {
          const data = readFeedback(JSON.parse(raw));
          if (!data) return null;
          return {
            priority: 2,
            conversion: () => ({
              node: $createFeedbackNode(data),
              after: () => [],
            }),
          };
        } catch {
          return null;
        }
      },
    };
  }
  exportDOM() {
    const element = this.createDOM();
    element.dataset.feedback = JSON.stringify(this.getLatest().__data);
    element.textContent = this.getTextContent();
    return { element };
  }
  decorate() {
    return <AnnotationView nodeKey={this.getKey()} item={this.__data} />;
  }
}

export function $createFeedbackNode(data: Feedback) {
  return $applyNodeReplacement(new FeedbackNode(data));
}
