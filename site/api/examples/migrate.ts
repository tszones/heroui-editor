import {
  type BlockNoteBlock,
  type BlockNoteInline,
  type EditorJsBlock,
  type EditorJsDocument,
  fromBlockNote,
  fromEditorJs,
  fromSlate,
  fromTiptap,
  type ProseMirrorMark,
  type ProseMirrorNode,
  type SlateElement,
  type SlateNode,
  type SlateText,
} from 'heroui-editor/migrate';
import { save } from './your-app.ts';

export function migrations() {
  // #region fromTiptap ProseMirrorNode ProseMirrorMark
  const bold: ProseMirrorMark = { type: 'bold' };
  const tiptap: ProseMirrorNode = {
    type: 'doc',
    content: [
      {
        type: 'paragraph',
        content: [{ type: 'text', text: 'Hi', marks: [bold] }],
      },
    ],
  };
  save(fromTiptap(tiptap).state);
  // #endregion
  // #region fromBlockNote BlockNoteBlock BlockNoteInline
  const hi: BlockNoteInline = { type: 'text', text: 'Hi', styles: {} };
  const blocks: BlockNoteBlock[] = [{ type: 'paragraph', content: [hi] }];
  save(fromBlockNote(blocks).state);
  // #endregion
  // #region fromEditorJs EditorJsDocument EditorJsBlock
  const title: EditorJsBlock = {
    type: 'header',
    data: { text: 'Hi', level: 2 },
  };
  const saved: EditorJsDocument = { version: '2.30.0', blocks: [title] };
  save(fromEditorJs(saved).state);
  // #endregion
  // #region fromSlate SlateNode SlateElement SlateText
  const word: SlateText = { text: 'Hi', bold: true };
  const line: SlateElement = { type: 'p', children: [word] };
  const value: SlateNode[] = [line];
  save(fromSlate(value).state);
  // #endregion
}
