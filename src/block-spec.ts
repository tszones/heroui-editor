import type { BaseSelection, LexicalCommand, LexicalNode } from 'lexical';
import type { LucideIcon } from 'lucide-react';

/**
 * How a block is edited. The registry is the only place that knows this, so a
 * new block cannot invent its own lifecycle.
 */
export type BlockSurface =
  | 'inline'
  /** Editable regions inside the same editor, e.g. the split block. */
  | 'regions'
  /** One or more separate Lexical editors owned by the block. */
  | 'nested'
  /** The block shows a summary and edits in a popover or sheet. */
  | 'preview'
  /** The block renders and handles its own interaction. */
  | 'custom';

export interface BlockSpec {
  id: string;
  label: string;
  /** Short marker shown in the slash menu, e.g. `#` or `---`. */
  hint?: string;
  icon: LucideIcon;
  surface: BlockSurface;
  /** Creates an empty block, ready to insert. */
  create: () => LexicalNode;
  /** Applies the type to the current selection. Present for text blocks only. */
  transform?: (selection: BaseSelection) => void;
  /**
   * Recognised and convertible, but left out of the built-in menus. Headings 5
   * and 6 arrive through Markdown, HTML and saved documents.
   */
  offMenu?: boolean;
  /** Block commands that replace the whole block through Lexical. */
  command?: LexicalCommand<void>;
  /** True when this node is the top-level element of the block. */
  matches: (node: LexicalNode) => boolean;
}
