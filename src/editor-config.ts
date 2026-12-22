import type {
  Klass,
  LexicalNode,
  LexicalNodeReplacement,
  SerializedEditorState,
} from 'lexical';
import type { DocumentStats } from './document-stats.ts';

export type { EditorProps } from './editor-props.ts';
export type {
  EditorVariants,
  HeadingEditorVariant,
  SelectionToolbarEditorVariant,
  SlashMenuEditorVariant,
  TableEditorVariant,
} from './editor-variant-model.ts';
export {
  defaultEditorVariants,
  headingEditorVariants,
  resolveEditorVariants,
  selectionToolbarEditorVariants,
  slashMenuEditorVariants,
  tableEditorVariants,
} from './editor-variant-model.ts';

export const toolbarPositions = ['top', 'bottom'] as const;
export type ToolbarPosition = (typeof toolbarPositions)[number];

/** `full` is the built-in toolbar. `compact` is the short one. */
export type ToolbarVariant = 'full' | 'compact';

/**
 * Fill for the writing area only. Chrome (toolbar, status bar, borders, code,
 * tables, menus) keeps its own tokens.
 *
 * `background` follows `--background` and `--foreground`, so a palette change
 * or a `--background` override shows up in the document.
 * `surface` is the card fill. `transparent` paints nothing and keeps
 * foreground text so the parent page shows through.
 */
export const editorCanvases = ['background', 'surface', 'transparent'] as const;
export type EditorCanvas = (typeof editorCanvases)[number];

/** Unknown values use the theme background so a bad host value stays readable. */
export function resolveEditorCanvas(
  value: EditorCanvas | undefined
): EditorCanvas {
  return value === 'surface' || value === 'transparent' ? value : 'background';
}

/** True when the host passed its own node in place of a built-in one. */
export function hostSuppliesNode(
  nodes: ReadonlyArray<Klass<LexicalNode> | LexicalNodeReplacement> | undefined,
  type: string
): boolean {
  if (!nodes) return false;
  return nodes.some((entry) => {
    const klass = typeof entry === 'function' ? entry : entry.replace;
    return klass.getType() === type;
  });
}

/** What `onChange` tells about the document, each worked out when it is read. */
export interface EditorChangeDetails extends DocumentStats {
  /** Plain text, including suggestions nobody has decided on. */
  readonly text: string;
  /** @deprecated Use the first argument of `onChange`. */
  readonly state: SerializedEditorState;
  /** @deprecated Use `characters`. */
  readonly characterCount: number;
  /** @deprecated Use `words`. */
  readonly wordCount: number;
}
