import { HistoryExtension } from '@lexical/history';
import { mergeRegister } from '@lexical/utils';
import { defineExtension } from 'lexical';
import { registerAccessibleOnDemand } from './accessible-on-demand.ts';
import { blockLimitsExtension } from './block-limits.ts';
import { blockStyleExtension } from './block-style-extension.ts';
import {
  divider,
  extendedBlocks,
  nodesOf,
  quote,
  unique,
} from './built-in/index.ts';
import { clipboardExtension } from './clipboard.ts';
import { codeGroupExtension } from './code-group-node.ts';
import { CommentMarkNode } from './comment-node.tsx';
import { registerFindShortcut } from './find-command.ts';
import { FootnoteNode } from './footnote-node.tsx';
import { ImageNode, imageCaptionExtension } from './image-node.tsx';
import { registerImages } from './image-register.ts';
import { registerKeyboardPaste } from './keyboard-paste.ts';
import { registerLinkShortcut } from './link-shortcut.ts';
import { numberedListExtension } from './list-numbering-extension.ts';
import { registerFullMarkdown } from './markdown-full.ts';
import { tableExtension } from './plain-table.ts';
import { richTextExtension } from './rich-text.ts';
import { safeRenderingExtension } from './safe-rendering.ts';
import { registerSectionClick } from './section-click.ts';
import {
  SuggestionBlockNode,
  SuggestionMarkNode,
} from './suggestion-nodes.tsx';
import { registerTabIndentation } from './tab-indentation.ts';
import { registerUndoState } from './undo-state.ts';
import { editorTheme } from './writer-theme.ts';
import { registerWritingOnDemand } from './writing-on-demand.tsx';

/**
 * The editor's root extension: nodes, and what a page needs before anybody
 * touches the text. The rest is downloaded the first time it is used:
 * - `writing.tsx`: keys, Markdown while typing and pasting, menus, hover
 *   controls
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
    tableExtension,
    clipboardExtension,
  ],
  nodes: [...divider.nodes, ImageNode, FootnoteNode],
  theme: editorTheme,
  register: (editor, _, state) => {
    registerFullMarkdown(editor);
    return mergeRegister(
      registerWritingOnDemand(editor),
      registerSectionClick(editor),
      registerFindShortcut(editor),
      // What is typed after it is an address: it must not reach the text.
      registerLinkShortcut(editor),
      // Tab would leave the text, and what is typed next would be lost.
      registerTabIndentation(editor),
      registerKeyboardPaste(editor),
      divider.register(editor),
      quote.register(editor),
      registerImages(editor),
      registerAccessibleOnDemand(editor),
      registerUndoState(editor, state.getDependency(HistoryExtension).output)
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
