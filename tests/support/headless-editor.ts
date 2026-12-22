import { CodeNode } from '@lexical/code';
import { AutoLinkNode, LinkNode } from '@lexical/link';
import { ListItemNode, ListNode } from '@lexical/list';
import { HorizontalRuleNode } from '@lexical/react/LexicalHorizontalRuleNode';
import { HeadingNode, QuoteNode } from '@lexical/rich-text';
import { TableCellNode, TableNode, TableRowNode } from '@lexical/table';
import { createEditor } from 'lexical';
import { exportMarkdown, importMarkdown } from '../../src/document-io.ts';
import { EquationNode } from '../../src/equation-node.tsx';
import { ImageNode } from '../../src/image-node.tsx';
import { outline } from './paste-outline.ts';
import type { DocumentNode } from './random-document.ts';

/** An editor without a page, for conversions that do not need one. */
export function createConverter() {
  const editor = createEditor({
    nodes: [
      CodeNode,
      AutoLinkNode,
      LinkNode,
      ListItemNode,
      ListNode,
      HorizontalRuleNode,
      HeadingNode,
      QuoteNode,
      TableCellNode,
      TableNode,
      TableRowNode,
      ImageNode,
      EquationNode,
    ],
    onError(error) {
      throw error;
    },
  });
  const convert = (document: { root: DocumentNode }) => {
    editor.setEditorState(editor.parseEditorState(JSON.stringify(document)));
    const before = outline(editor.getEditorState().toJSON());
    const markdown = exportMarkdown(editor);
    importMarkdown(editor, markdown);
    return {
      before,
      markdown,
      after: outline(editor.getEditorState().toJSON()),
      again: exportMarkdown(editor),
    };
  };
  /** What Markdown becomes in the editor. */
  convert.read = (source: string) => {
    importMarkdown(editor, source);
    return outline(editor.getEditorState().toJSON());
  };
  /** Reads Markdown and writes it again. */
  convert.markdown = (source: string) => {
    importMarkdown(editor, source);
    return exportMarkdown(editor);
  };
  return convert;
}
