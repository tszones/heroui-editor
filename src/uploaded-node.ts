import { DecoratorNode, type NodeKey } from 'lexical';
import type { JSX } from 'react';

/**
 * A block whose file may still be on its way. Until the upload ends the block
 * has no address and holds the id of the upload instead.
 */
export abstract class UploadedNode extends DecoratorNode<JSX.Element> {
  __src: string;
  __name: string;
  __upload: string;

  constructor(src = '', name = '', upload = '', key?: NodeKey) {
    super(key);
    this.__src = src;
    this.__name = name;
    this.__upload = src ? '' : upload;
  }
  getSource(): string {
    return this.getLatest().__src;
  }
  getName(): string {
    return this.getLatest().__name;
  }
  getUpload(): string {
    return this.getLatest().__upload;
  }
  setSource(src: string): this {
    const node = this.getWritable();
    node.__src = src;
    node.__upload = '';
    return node;
  }
  isInline() {
    return false;
  }
  createDOM() {
    const figure = document.createElement('figure');
    figure.className = 'my-3 first:mt-0 last:mb-0';
    return figure;
  }
  updateDOM() {
    return false;
  }
}
