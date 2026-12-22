import { HistoryExtension } from '@lexical/history';
import { registerMarkdownShortcuts } from '@lexical/markdown';
import { TableExtension } from '@lexical/table';
import { mergeRegister } from '@lexical/utils';
import { defineExtension } from 'lexical';
import { registerAccessibleLists } from './accessible-lists.ts';
import { registerAutoLink } from './auto-link.ts';
import { blockLimitsExtension } from './block-limits.ts';
import { blockStyleExtension } from './block-style-extension.ts';
import { divider, extendedBlocks, nodesOf, unique } from './built-in/index.ts';
import { registerCheckListShortcut } from './check-list-shortcut.ts';
import { clipboardExtension } from './clipboard.ts';
import { codeGroupExtension } from './code-group-node.ts';
import { CommentMarkNode } from './comment-node.tsx';
import { markdownRules } from './defined-markdown.ts';
import { registerFindShortcut } from './find-command.ts';
import { registerFormatShortcuts } from './format-shortcuts.ts';
import { ImageNode, imageCaptionExtension } from './image-node.tsx';
import { registerImages } from './image-register.ts';
import { numberedListExtension } from './list-numbering-extension.ts';
import { typingRules } from './markdown-limits.ts';
import { registerMarkdownPaste } from './markdown-paste.ts';
import { richTextExtension } from './rich-text.ts';
import { safeRenderingExtension } from './safe-rendering.ts';
import {
  SuggestionBlockNode,
  SuggestionMarkNode,
} from './suggestion-nodes.tsx';
import { registerTabIndentation } from './tab-indentation.ts';
import { registerTableArrows } from './table-arrows.ts';
import { editorTheme } from './theme.ts';

/**
 * The editor's root extension. Markdown input rules live here so every consumer
 * gets `# `, `- `, `> `, and `` ` `` shortcuts without wiring them again.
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
    const rules = markdownRules(editor).filter(
      (rule) => !('dependencies' in rule) || editor.hasNodes(rule.dependencies)
    );
    return mergeRegister(
      registerMarkdownShortcuts(editor, typingRules(editor, rules)),
      registerAutoLink(editor),
      registerFormatShortcuts(editor),
      registerFindShortcut(editor),
      registerCheckListShortcut(editor),
      registerTabIndentation(editor),
      registerTableArrows(editor),
      divider.register(editor),
      registerImages(editor),
      registerMarkdownPaste(editor, rules),
      registerAccessibleLists(editor)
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
