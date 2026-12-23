import { $createHeadingNode } from '@lexical/rich-text';
import {
  $createParagraphNode,
  $createTextNode,
  $getEditor,
  $isElementNode,
  DecoratorNode,
  ElementNode,
  type Klass,
  type LexicalNode,
  type LexicalUpdateJSON,
  type NodeKey,
  type RangeSelection,
  type SerializedElementNode,
  type SerializedLexicalNode,
} from 'lexical';
import type { JSX } from 'react';
import { localeOf } from './announcer.ts';
import { $isBlankItem } from './block-blank.ts';
import { blockText, readBlockData } from './block-data.ts';
import { type DefinedNode, rememberDefinition } from './block-node.ts';
import {
  bodyOf,
  createContentHost,
  createHost,
  importBlock,
  writeBlock,
} from './block-node-dom.ts';
import { holdsBlocks } from './block-owner.ts';
import { $placeOf } from './block-place-of.ts';
import type { BlockDefinition } from './define-block.ts';
import { DefinedBlock } from './defined-block.tsx';
import { localizedText } from './localized-text.ts';

type Saved = Record<string, unknown>;
type NodeClass = Klass<LexicalNode> & { create(saved: Saved): DefinedNode };

/** A block without text: React draws all of it. */
function plainClass(definition: BlockDefinition): NodeClass {
  return class DefinedPlainNode extends DecoratorNode<JSX.Element> {
    __data: object;

    static getType(): string {
      return definition.type;
    }
    static clone(node: DefinedPlainNode): DefinedPlainNode {
      return new DefinedPlainNode(node.__data, node.__key);
    }
    static create(saved: Saved): DefinedPlainNode {
      return new DefinedPlainNode(readBlockData(definition, saved));
    }
    constructor(data: object = definition.data, key?: NodeKey) {
      super(key);
      this.__data = data;
    }
    static importJSON(saved: SerializedLexicalNode): DefinedPlainNode {
      return DefinedPlainNode.create({ ...saved }).updateFromJSON(saved);
    }
    exportJSON(): SerializedLexicalNode {
      return { ...super.exportJSON(), ...this.getLatest().__data };
    }
    static importDOM() {
      return importBlock(definition, DefinedPlainNode.create);
    }
    exportDOM() {
      return writeBlock(definition, this.getLatest().__data);
    }
    createDOM(): HTMLElement {
      return createHost(definition);
    }
    updateDOM(): false {
      return false;
    }
    isInline(): false {
      return false;
    }
    getTextContent(): string {
      const text = blockText(definition, this.getLatest().__data, '');
      // Lexical separates blocks by a blank line only where they hold text.
      return text && this.getNextSibling() ? `${text}\n\n` : text;
    }
    decorate(): JSX.Element {
      return (
        <DefinedBlock
          definition={definition}
          data={this.__data}
          blockKey={this.__key}
        />
      );
    }
  };
}

/** A block with text: Lexical keeps the text, React draws what is around it. */
function contentClass(definition: BlockDefinition): NodeClass {
  const isContainer = holdsBlocks(definition);
  return class DefinedContentNode extends ElementNode {
    __data: object;

    static getType(): string {
      return definition.type;
    }
    static clone(node: DefinedContentNode): DefinedContentNode {
      return new DefinedContentNode(node.__data, node.__key);
    }
    static create(saved: Saved): DefinedContentNode {
      return new DefinedContentNode(readBlockData(definition, saved));
    }
    constructor(data: object = definition.data, key?: NodeKey) {
      super(key);
      this.__data = data;
    }
    static importJSON(saved: SerializedElementNode): DefinedContentNode {
      return DefinedContentNode.create({ ...saved }).updateFromJSON(
        saved as LexicalUpdateJSON<SerializedElementNode>
      );
    }
    exportJSON(): SerializedElementNode {
      return { ...super.exportJSON(), ...this.getLatest().__data };
    }
    static importDOM() {
      return importBlock(definition, DefinedContentNode.create);
    }
    exportDOM() {
      const place = $placeOf(this, true);
      if (place.count > 0 && $isBlankItem(this)) return { element: null };
      return writeBlock(definition, this.getLatest().__data, place);
    }
    createDOM(): HTMLElement {
      return createContentHost(definition);
    }
    updateDOM(): false {
      return false;
    }
    getDOMSlot(element: HTMLElement) {
      const slot = super.getDOMSlot(element);
      const body = bodyOf(element);
      return body ? slot.withElement(body) : slot;
    }
    getTextContent(): string {
      const { __data } = this.getLatest();
      return blockText(definition, __data, super.getTextContent());
    }
    isShadowRoot(): boolean {
      return isContainer;
    }
    canBeEmpty(): boolean {
      return !isContainer;
    }
    // Pasted text goes into it. Lexical would put the text in its place, and
    // the data of the block would go with it.
    canMergeWhenEmpty(): boolean {
      return !isContainer;
    }
    canIndent(): false {
      return false;
    }
    insertNewAfter(_selection: RangeSelection, restoreSelection?: boolean) {
      const paragraph = $createParagraphNode();
      this.insertAfter(paragraph, restoreSelection);
      return paragraph;
    }
    collapseAtStart(): boolean {
      if (isContainer) return false;
      const paragraph = $createParagraphNode();
      paragraph.append(...this.getChildren());
      this.replace(paragraph);
      return true;
    }
  };
}

const classes = new WeakMap<BlockDefinition, NodeClass>();

/** One class per definition, so blocks move between editors on a page. */
export function nodeClassOf(definition: BlockDefinition): NodeClass {
  const current = classes.get(definition);
  if (current) return current;
  const klass =
    (definition.content ?? 'none') === 'none'
      ? plainClass(definition)
      : contentClass(definition);
  rememberDefinition(klass, definition);
  classes.set(definition, klass);
  return klass;
}

function $startItems({ item, start = [{}] }: BlockDefinition): LexicalNode[] {
  if (!item) return [];
  const locale = localeOf($getEditor());
  return start.map(({ text, data }) => {
    const node = $createDefinedBlock(item, data);
    if (!text || !$isElementNode(node)) return node;
    const words = $createTextNode(localizedText(text, locale));
    const first = node.getFirstChild();
    ($isElementNode(first) ? first : node).append(words);
    // The writer goes on below a title that is already there.
    if (item.title) node.append($createParagraphNode());
    return node;
  });
}

/** A new block with the fields it starts with, unless `data` names others. */
export function $createDefinedBlock(
  definition: BlockDefinition,
  data?: object
): DefinedNode {
  const node = nodeClassOf(definition).create({ ...definition.data, ...data });
  if (!$isElementNode(node)) return node;
  if (definition.item) node.append(...$startItems(definition));
  else if (definition.title) node.append($createHeadingNode('h3'));
  else if (definition.content === 'blocks') node.append($createParagraphNode());
  return node;
}
