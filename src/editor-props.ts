import type {
  Klass,
  LexicalEditor,
  LexicalNode,
  LexicalNodeReplacement,
  SerializedEditorState,
} from 'lexical';
import type { ReactElement, ReactNode } from 'react';
import type { BlockId } from './block-access.ts';
import type { BlockStyles } from './block-style-model.ts';
import type { EditorExtension } from './define-command.ts';
import type { OldEditorProps } from './deprecated-props.ts';
import type {
  EditorCanvas,
  EditorChangeDetails,
  ToolbarPosition,
} from './editor-config.ts';
import type { EditorMessagesOverride } from './editor-messages.tsx';
import type { EditorVariants } from './editor-variant-model.ts';
import type { FileUploader } from './file-source.ts';
import type { FormatId } from './format-access.ts';
import type { HeadingLinkOptions } from './heading-ids.ts';
import type { HeadingLevel } from './heading-levels.ts';
import type { ImageUploader } from './image-source.ts';

export interface EditorProps extends OldEditorProps {
  /** Classes for the frame around toolbar, document and status bar. */
  className?: string;
  /** Classes for the text field itself. */
  contentClassName?: string;
  /**
   * Writing-area fill. The theme background lets the document follow
   * `--background`. Use `surface` for a card, or `transparent` to show the
   * parent through the canvas.
   * @default 'background'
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
   * @default true
   */
  toolbar?: boolean | 'compact' | ReactElement;
  /** Puts the built-in or custom toolbar above or below the document. @default 'top' */
  toolbarPosition?: ToolbarPosition;
  /**
   * Use the default slash menu, hide it, or render your own, usually built on
   * `TriggerMenuPopover`. It mounts each time the menu opens.
   * @default true
   */
  slashMenu?: boolean | ReactElement;
  /**
   * Use the default selection toolbar, hide it, or render your own inside the
   * composer, usually built on `SelectionToolbar`.
   * @default true
   */
  selectionToolbar?: boolean | ReactElement;
  /**
   * Use the default toolbar for a selected image, hide it, or render your own
   * inside the composer, usually built on `ImageToolbar`.
   * @default true
   */
  imageToolbar?: boolean | ReactElement;
  /**
   * Use the default find bar, turn find off, or render your own, usually
   * built on `FindPanel`.
   * @default true
   */
  findPanel?: boolean | ReactElement;
  /** Offer a Comment action on the selection toolbar. @default false */
  comments?: boolean;
  /**
   * Author stored on new comments. The default follows the language of the
   * editor.
   * @default 'You'
   */
  commentAuthor?: string;
  /** Optional BCP 47 language tag for React Aria, text direction and dictation. */
  locale?: string;
  /**
   * Offer browser speech recognition. Starts only after a separate user
   * action.
   * @default false
   */
  dictation?: boolean;
  /** Show word and character counts below the document. @default false */
  statusBar?: boolean;
  /** Show a soft character limit without truncating the document. */
  maxLength?: number;
  /**
   * Highlight #topics and [placeholders] while retaining their literal text.
   * @default false
   */
  textPatterns?: boolean;
  /** Give the block under the pointer a right-click menu. @default false */
  contextMenu?: boolean;
  /** People to offer after `@`. */
  mentions?: readonly { id: string; name: string }[];
  /** Words to offer while typing. Tab accepts one. */
  completions?: readonly string[];
  /** Enable :shortcode suggestions and the emoji picker. @default true */
  emoji?: boolean;
  /**
   * Set false for hosts that can only persist the standard blocks and their
   * own nodes.
   * @default true
   */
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
  blocks?: readonly BlockId[];
  /**
   * Formats people can use, for example `['bold', 'italic', 'link']`. The rest
   * leaves the toolbars, menus and shortcuts, and pasted text comes in without
   * it. That includes merged cells and widths (`tableLayout`) and the width of
   * images (`imageLayout`). Formats already in a saved document stay. Omit to
   * allow every format. Set at mount. For documents saved as Markdown, spread
   * `markdownOnly`: `<Editor {...markdownOnly} />`.
   */
  formats?: readonly FormatId[];
  /**
   * Allow media blocks and URL paste into an empty paragraph. YouTube previews
   * load by default; Figma and X load on request.
   * @default false
   */
  embeds?: boolean;
  /**
   * Offer equations. Off when `nodes` brings a formula node of your own.
   * @default true
   */
  equations?: boolean;
  /** Gutter controls for inserting and reordering the hovered block. @default false */
  blockHandle?: boolean;
  /**
   * Escape or a drag beside the text selects whole blocks, to move, convert or
   * delete them together.
   * @default the value of `blockHandle`
   */
  blockSelection?: boolean;
  /**
   * Compact insert/delete row and column controls on hovered or focused
   * editable tables.
   * @default true
   */
  tableHoverActions?: boolean;
  /**
   * Wrap long lines inside code blocks. Set false to keep lines on one line
   * with horizontal scrolling.
   * @default true
   */
  codeBlockWrap?: boolean;
  /**
   * Styles the writer can pick per block, the default first. Copy style files
   * from the registry, or use the built-in `gridTable` and `plainCode`. Blocks
   * left out keep one look; an empty list offers the switches only. Keep the
   * object stable between renders.
   */
  blockStyles?: BlockStyles;
  /**
   * Show the document without letting people change it. Your code still can.
   * @default false
   */
  readOnly?: boolean;
  /** Enable file selection, paste and drop with application-owned storage. */
  uploadImage?: ImageUploader;
  /**
   * Adds Video and File to the insert menus and accepts dropped or pasted
   * files. The uploader also receives the upload progress callback.
   */
  uploadFile?: FileUploader;
  /** Shown while the document is empty. The default follows the language. */
  placeholder?: string;
  /** Names the text field for screen readers. */
  'aria-label'?: string;
  /** Fills an empty document with Lexical nodes. Does not run with `defaultValue`. */
  seed?: () => void;
  /**
   * The document to start with: what `onChange` gave you, as an object or as a
   * JSON string, or Markdown. Read once. Give `Editor` another `key` to open a
   * different document.
   */
  defaultValue?: SerializedEditorState | string | null;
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
  /**
   * Runs after every change to the content, by a person or by code, and not for
   * the document it starts with. Save `state` and pass it to `defaultValue`.
   */
  onChange?: (
    state: SerializedEditorState,
    details: EditorChangeDetails
  ) => void;
  /**
   * Gives you the editor for calls such as `insertTable(editor)`. Runs once,
   * before `defaultValue` is loaded.
   */
  onEditorReady?: (editor: LexicalEditor) => void;
}
