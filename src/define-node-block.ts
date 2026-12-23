import type { Transformer } from '@lexical/markdown';
import type {
  BaseSelection,
  Klass,
  LexicalCommand,
  LexicalEditor,
  LexicalNode,
} from 'lexical';
import type { LucideIcon } from 'lucide-react';
import type { BlockGroup } from './define-block.ts';
import type { LocalizedText } from './localized-text.ts';
import type { Suggestion } from './suggestions.ts';

/**
 * A block with a Lexical node class of its own. The built-in blocks are written
 * this way. For a new block, `defineBlock` needs no class.
 */
export interface NodeBlockOptions {
  /** Its id in menus and in `messages`, for example `callout`. */
  type: string;
  /** One text, or one per language. */
  label: LocalizedText;
  icon: LucideIcon;
  /** Short marker at the end of the menu row, for example `---`. */
  hint?: string;
  keywords?: readonly string[];
  /** Part of the slash menu. Defaults to `insert`. */
  group?: BlockGroup;
  /** Known to the editor, but not offered in menus. */
  isHidden?: boolean;
  /** The block itself first, then nodes that only occur inside it. */
  nodes: readonly Klass<LexicalNode>[];
  /** An empty block for the menus. Leave it out for one that needs an answer first. */
  create?(): LexicalNode;
  /** Set when several blocks share a class, such as headings. */
  matches?(node: LexicalNode): boolean;
  /** Turns the selected text into the block. Without it the block is inserted. */
  convert?(selection: BaseSelection): void;
  /** A Lexical command that does the same as `convert`. */
  command?: LexicalCommand<void>;
  /** Rules for typing, pasting, importing and exporting Markdown. */
  markdown?: readonly Transformer[];
  /** Keys and commands. Returns the cleanup. */
  register?(editor: LexicalEditor): () => void;
}

export type NodeBlockDefinition = NodeBlockOptions & {
  readonly kind: 'node-block';
  /** Made by `defineInline`. */
  readonly isInline?: true;
  /** Offered after `@`, next to the people of `mentions`. */
  suggest?(query: string, lang: string): readonly Suggestion[];
};

/** Puts a Lexical node class into the menus, Markdown and the block handle. */
export function defineNodeBlock<Options extends NodeBlockOptions>(
  options: Options
): Options & { readonly kind: 'node-block' } {
  const { type, nodes } = options;
  if (typeof type !== 'string' || !type)
    throw new TypeError(
      'defineNodeBlock: "type" is missing, for example type: "callout".'
    );
  if (!Array.isArray(nodes) || nodes.length === 0 || nodes.includes(undefined))
    throw new TypeError(
      `defineNodeBlock "${type}": "nodes" needs your Lexical node class, for example nodes: [CalloutNode].`
    );
  return { ...options, kind: 'node-block' };
}

/** True when the node is this block. */
export const isNodeBlock = (
  { nodes, matches }: NodeBlockOptions,
  node: LexicalNode
): boolean => (matches ? matches(node) : node instanceof nodes[0]);
