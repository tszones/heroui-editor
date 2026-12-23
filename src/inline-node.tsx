import type {
  DecoratorNode,
  Klass,
  LexicalEditor,
  LexicalNode,
  NodeKey,
  SerializedLexicalNode,
} from 'lexical';
import { type ComponentType, type JSX, useSyncExternalStore } from 'react';
import { parseBlockData } from './block-data.ts';
import type { InlineDefinition } from './define-inline.ts';
import { type DemandStatus, demandStore } from './demand-store.ts';
import { inlineText, readInlineData } from './inline-text.ts';
import { useInlineLanguage } from './use-inline-language.ts';

/** Panels, keys and focus. Only editors need them. */
export const inlineHost = demandStore(() => import('./inline-host.tsx'));

/** What the editor hands over, so that readers do not download it. */
export interface InlineKit {
  Base: typeof DecoratorNode<JSX.Element>;
  /** Says that the download failed and offers to try again. */
  Notice?: ComponentType<{ status: DemandStatus; onRetry: () => void }>;
}

export type InlineNode = DecoratorNode<JSX.Element> & { __data: object };

type InlineClass = Klass<InlineNode> & {
  /** From saved fields. Damaged ones start over. */
  create(saved: object): InlineNode;
};

const definitions = new WeakMap<object, InlineDefinition>();

export const inlineOf = (
  node: object | null | undefined
): InlineDefinition | undefined =>
  node ? definitions.get(node.constructor) : undefined;

export const $isInlineNode = (
  node: LexicalNode | null | undefined
): node is InlineNode => inlineOf(node) !== undefined;

export interface HostProps {
  definition: InlineDefinition;
  data: object;
  editor: LexicalEditor;
  nodeKey: NodeKey;
}

const retry = () => void inlineHost.start();

/** Reads as it should until the rest arrives, and also when it never does. */
function InlineOnDemand({
  Notice,
  ...props
}: HostProps & Pick<InlineKit, 'Notice'>) {
  const lang = useInlineLanguage();
  const state = useSyncExternalStore(
    inlineHost.subscribe,
    inlineHost.read,
    inlineHost.readOnServer
  );
  if ('module' in state) return <state.module.InlineHost {...props} />;
  return (
    <>
      <props.definition.View data={props.data} lang={lang} />
      {Notice && state.status === 'failed' ? (
        <Notice status="failed" onRetry={retry} />
      ) : null}
    </>
  );
}

/** The base class comes from the editor, so readers do not download Lexical. */
export function inlineClass(
  definition: InlineDefinition,
  { Base, Notice }: InlineKit
): InlineClass {
  const { type } = definition;
  class DefinedInlineNode extends Base {
    __data: object;

    static getType(): string {
      return type;
    }
    static clone(node: DefinedInlineNode): DefinedInlineNode {
      return new DefinedInlineNode(node.__data, node.__key);
    }
    static create(saved: object): DefinedInlineNode {
      return new DefinedInlineNode(readInlineData(definition, saved));
    }
    constructor(data: object = definition.data, key?: NodeKey) {
      super(key);
      this.__data = data;
    }
    static importJSON(saved: SerializedLexicalNode): DefinedInlineNode {
      return DefinedInlineNode.create(saved).updateFromJSON(saved);
    }
    exportJSON(): SerializedLexicalNode {
      const { __data } = this.getLatest();
      const text = inlineText(definition, __data);
      return { ...super.exportJSON(), ...__data, ...{ text } };
    }
    static importDOM() {
      return {
        span: (element: HTMLElement) => {
          const { inline, inlineData } = element.dataset;
          const saved = inline === type ? parseBlockData(inlineData) : null;
          if (!saved) return null;
          return {
            priority: 4 as const,
            conversion: () => ({
              node: DefinedInlineNode.create(saved),
              after: () => [],
            }),
          };
        },
      };
    }
    exportDOM() {
      const element = this.createDOM();
      element.dataset.inlineData = JSON.stringify(this.getLatest().__data);
      element.textContent = this.getTextContent();
      return { element };
    }
    createDOM(): HTMLElement {
      const element = document.createElement('span');
      element.dataset.inline = type;
      return element;
    }
    updateDOM(): false {
      return false;
    }
    isInline(): true {
      return true;
    }
    getTextContent(): string {
      return inlineText(definition, this.getLatest().__data);
    }
    decorate(editor: LexicalEditor): JSX.Element {
      return (
        <InlineOnDemand
          definition={definition}
          data={this.__data}
          editor={editor}
          nodeKey={this.__key}
          Notice={Notice}
        />
      );
    }
  }
  definitions.set(DefinedInlineNode, definition);
  return DefinedInlineNode;
}
