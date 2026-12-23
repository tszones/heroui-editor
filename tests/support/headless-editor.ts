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

/** An editor without a page that knows the blocks of Markdown. */
export const createDocumentEditor = () =>
  createEditor({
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

/** An editor without a page, as on a server. */
export const createHeadless = createDocumentEditor;

/** Conversions that do not need a page. */
export function createConverter() {
  const editor = createDocumentEditor();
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
