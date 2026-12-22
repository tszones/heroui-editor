import type {
  Klass,
  LexicalEditor,
  LexicalNode,
  LexicalNodeReplacement,
  SerializedEditorState,
} from 'lexical';
import type { ReactElement, ReactNode } from 'react';

import type { EditorBlock } from './block-access.ts';
import type { BlockStyles } from './block-style-model.ts';
import type { EditorExtension } from './define-command.ts';
import type { EditorMessagesOverride } from './editor-messages.tsx';
import type { EditorVariants } from './editor-variant-model.ts';
import type { FileUploader } from './file-source.ts';
import type { HeadingLinkOptions } from './heading-ids.ts';
import type { HeadingLevel } from './heading-levels.ts';
import type { ImageUploader } from './image-source.ts';
import type { SuggestionMenuDefinition } from './trigger-menu-types.ts';

export type {
  EditorVariants,
  FloatingToolbarEditorVariant,
  HeadingEditorVariant,
  SlashMenuEditorVariant,
  TableEditorVariant,
} from './editor-variant-model.ts';
export {
  defaultEditorVariants,
  floatingToolbarEditorVariants,
  headingEditorVariants,
  resolveEditorVariants,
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

/** Details from the same committed document as the change callback. */
export interface EditorChangeDetails {
  state: SerializedEditorState;
  /** Raw document text, including unresolved suggestion text. */
  text: string;
  /** Empty root or one blank paragraph; non-text blocks count as content. */
  isEmpty: boolean;
  characterCount: number;
  wordCount: number;
}

export interface EditorProps {
  className?: string;
  contentClassName?: string;
  /**
   * Writing-area fill. Defaults to the theme background so the document
   * follows `--background`. Use `surface` for a card, or `transparent` to
   * show the parent through the canvas.
   */
  canvas?: EditorCanvas;
  /**
   * Visual treatments for the table, selection toolbar, headings and slash
   * menu. Omitted groups and unknown values stay on `default`, which matches
   * the original appearance. Colors come from the active theme.
   */
  variants?: EditorVariants;
  /**
   * Use the default toolbar, a short built-in toolbar, hide it, or render
   * your controls inside the composer.
   */
  toolbar?: boolean | 'compact' | ReactElement;
  /** Puts the built-in or custom toolbar above or below the document. */
  toolbarPosition?: ToolbarPosition;
  /**
   * Use the default slash menu, hide it, or render your own, usually built on
   * `SlashMenuPopover`. It mounts each time the menu opens.
   */
  slashMenu?: boolean | ReactElement;
  /** Host-defined trigger menus. Keep the definitions array stable between renders. */
  suggestionMenus?: readonly SuggestionMenuDefinition[];
  /**
   * Use the default selection toolbar, hide it, or render your own inside the
   * composer, usually built on `SelectionToolbar`.
   */
  floatingToolbar?: boolean | ReactElement;
  /**
   * Use the default toolbar for a selected image, hide it, or render your own
   * inside the composer, usually built on `ImageToolbar`.
   * @default true
   */
  imageToolbar?: boolean | ReactElement;
  /**
   * Use the default find bar, turn find off, or render your own, usually
   * built on `FindPanel`.
   */
  findPanel?: boolean | ReactElement;
  /** Offer a Comment action on the selection toolbar. */
  comments?: boolean;
  /** Author stored on new comment entries. Defaults to You. */
  commentAuthor?: string;
  /** Optional BCP 47 language tag for React Aria, text direction and dictation. */
  locale?: string;
  /** Offer browser speech recognition. Starts only after a separate user action. */
  dictation?: boolean;
  /** Word and character counts below the document. */
  statusBar?: boolean;
  /** Show a soft character limit without truncating the document. */
  maxLength?: number;
  /** Highlight #topics and [placeholders] while retaining their literal text. */
  textPatterns?: boolean;
  /** Right-click commands for the targeted top-level block. */
  contextMenu?: boolean;
  /** Local suggestions for @mentions and word completion. */
  mentions?: readonly { id: string; name: string }[];
  completions?: readonly string[];
  /** Enable :shortcode suggestions and the emoji picker. */
  emoji?: boolean;
  /** Set false for hosts that can only persist the standard blocks and their own nodes. */
  extendedNodes?: boolean;
  /**
   * Heading levels in every menu, for the shortcuts and for typing `#`.
   * Documents keep the other levels they already have.
   * @default [1, 2, 3, 4]
   */
  headingLevels?: readonly HeadingLevel[];
  /**
   * Adds a toolbar button and Alt+Shift+F that let the editor fill the window.
   * Escape goes back.
   * @default false
   */
  fullscreen?: boolean;
  /**
   * Gives every heading the same id as `DocumentReader`, a button that copies
   * the link to it, and opens the section named in the page address.
   * @default false
   */
  headingLinks?: boolean | HeadingLinkOptions;
  /**
   * Blocks people can create, for example `['bullet', 'quote', 'code']`. Menus
   * offer only these, and typing or pasting anything else gives plain text.
   * Text is always available. Blocks already in a saved document stay, and so
   * do those in `extensions`. Omit to allow every block. Set at mount.
   */
  blocks?: readonly EditorBlock[];
  /** Allow media blocks and URL paste into an empty paragraph. YouTube previews load by default; Figma and X load on request. */
  embeds?: boolean;
  /** Hide equation insertion when the host supplies its own math workflow. */
  equations?: boolean;
  /** Gutter controls for inserting and reordering the hovered block. */
  blockHandle?: boolean;
  /**
   * Escape or a drag beside the text selects whole blocks, to move, convert or
   * delete them together. On by default where `blockHandle` is on.
   */
  blockSelection?: boolean;
  /** Compact insert/delete row and column controls on hovered or focused editable tables. */
  tableHoverActions?: boolean;
  /** Wrap long lines inside code blocks. Set false to keep lines on one line with horizontal scrolling. */
  codeBlockWrap?: boolean;
  /**
   * Styles the writer can pick per block, the default first. Copy style files
   * from the registry, or use the built-in `gridTable` and `plainCode`. Blocks
   * left out keep one look; an empty list offers the switches only. Keep the
   * object stable between renders.
   */
  blockStyles?: BlockStyles;
  readOnly?: boolean;
  /** Enable file selection, paste and drop with application-owned storage. */
  uploadImage?: ImageUploader;
  /**
   * Adds Video and File to the insert menus and accepts dropped or pasted
   * files. The uploader also receives the upload progress callback.
   */
  uploadFile?: FileUploader;
  placeholder?: string;
  /** Accessible name for the editable surface. */
  ariaLabel?: string;
  /** Runs inside an editor update when the document is empty and no initial state was given. */
  seed?: () => void;
  /**
   * Document to show on mount. A string is parsed as serialized editor state.
   * When this is set, `seed` does not run.
   */
  initialState?: SerializedEditorState | string | null;
  /**
   * Extra nodes from this package's Lexical copy. Pass a stable array:
   * a new array on each render recreates the editor. A host image node
   * replaces the built-in one.
   */
  nodes?: ReadonlyArray<Klass<LexicalNode> | LexicalNodeReplacement>;
  /**
   * What `defineBlock`, `defineCommand` and `defineTrigger` return. Define the
   * array outside the component: a new one on each render recreates the editor.
   */
  extensions?: readonly EditorExtension[];
  /** Replaces visible control copy. Omitted groups keep the English defaults. */
  messages?: EditorMessagesOverride;
  /**
   * Plugins rendered inside the composer. They can call
   * `useLexicalComposerContext`; the editor does not.
   */
  children?: ReactNode;
  onChange?: (state: SerializedEditorState) => void;
  /** Optional text and counts on content changes. Does not export HTML. */
  onChangeDetails?: (details: EditorChangeDetails) => void;
  /** Receives the Lexical editor instance once it exists. */
  onEditorReady?: (editor: LexicalEditor) => void;
}
