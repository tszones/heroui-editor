import { HistoryExtension } from '@lexical/history';
import { TableExtension } from '@lexical/table';
import { mergeRegister } from '@lexical/utils';
import { defineExtension } from 'lexical';
import { registerAccessibleLists } from './accessible-lists.ts';
import { registerAutoLink } from './auto-link.ts';
import { blockLimitsExtension } from './block-limits.ts';
import { blockStyleExtension } from './block-style-extension.ts';
import {
  divider,
  extendedBlocks,
  nodesOf,
  quote,
  unique,
} from './built-in/index.ts';
import { registerCheckListShortcut } from './check-list-shortcut.ts';
import { clipboardExtension } from './clipboard.ts';
import { codeGroupExtension } from './code-group-node.ts';
import { CommentMarkNode } from './comment-node.tsx';
import { registerFindShortcut } from './find-command.ts';
import { registerFormatShortcuts } from './format-shortcuts.ts';
import { ImageNode, imageCaptionExtension } from './image-node.tsx';
import { registerImages } from './image-register.ts';
import { numberedListExtension } from './list-numbering-extension.ts';
import { registerFullMarkdown } from './markdown-full.ts';
import { richTextExtension } from './rich-text.ts';
import { safeRenderingExtension } from './safe-rendering.ts';
import {
  SuggestionBlockNode,
  SuggestionMarkNode,
} from './suggestion-nodes.tsx';
import { registerTabIndentation } from './tab-indentation.ts';
import { registerTableArrows } from './table-arrows.ts';
import { registerUndoState } from './undo-state.ts';
import { editorTheme } from './writer-theme.ts';
import { registerWritingOnDemand } from './writing-on-demand.tsx';

/**
 * The editor's root extension: nodes, and what a page needs before anybody
 * touches the text. The rest is downloaded the first time it is used:
 * - `writing.tsx`: Markdown while typing and pasting, menus, hover controls
 * - `document-parts.tsx`: code headers, callout icons, equations, copying
 * - `code-part.ts`: code colors and diagrams, with the first code block
 * - `panels.tsx`: dialogs, forms and the find bar, or anything else with a
 *   text field in it
 *
 * Every consumer still gets `# `, `- ` and `> ` shortcuts.
 */
export const baseEditorExtension = defineExtension({
  name: '@heroui-editor/base',
  namespace: 'heroui-editor/base',
  dependencies: [
    blockLimitsExtension,
    richTextExtension,
    HistoryExtension,
    numberedListExtension,
    blockStyleExtension,
    imageCaptionExtension,
    safeRenderingExtension,
    TableExtension,
    clipboardExtension,
  ],
  nodes: [...divider.nodes, ImageNode],
  theme: editorTheme,
  register: (editor) => {
    registerFullMarkdown(editor);
    return mergeRegister(
      registerWritingOnDemand(editor),
      registerAutoLink(editor),
      registerFormatShortcuts(editor),
      registerFindShortcut(editor),
      registerCheckListShortcut(editor),
      registerTabIndentation(editor),
      registerTableArrows(editor),
      divider.register(editor),
      quote.register(editor),
      registerImages(editor),
      registerAccessibleLists(editor),
      registerUndoState(editor)
    );
  },
});

export const herouiEditorExtension = defineExtension({
  name: '@heroui-editor/core',
  namespace: 'heroui-editor',
  dependencies: [baseEditorExtension, codeGroupExtension],
  nodes: [
    ...nodesOf(extendedBlocks),
    CommentMarkNode,
    SuggestionMarkNode,
    SuggestionBlockNode,
  ],
  register: (editor) =>
    mergeRegister(
      ...unique(extendedBlocks.flatMap(({ register }) => register ?? [])).map(
        (register) => register(editor)
      )
    ),
});
