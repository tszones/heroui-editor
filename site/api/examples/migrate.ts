import {
  type BlockNoteBlock,
  type BlockNoteInline,
  type DraftBlock,
  type DraftDocument,
  type DraftEntity,
  type DraftOptions,
  type DraftStyle,
  type EditorJsBlock,
  type EditorJsDocument,
  fromBlockNote,
  fromDraft,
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
  // #region fromDraft DraftDocument DraftBlock DraftEntity DraftOptions DraftStyle
  const link: DraftEntity = {
    type: 'LINK',
    data: { url: 'https://example.com' },
  };
  const block: DraftBlock = {
    type: 'header-two',
    text: 'Hi there',
    inlineStyleRanges: [{ offset: 0, length: 2, style: 'BRAND' }],
    entityRanges: [{ offset: 3, length: 5, key: 0 }],
  };
  const draft: DraftDocument = { blocks: [block], entityMap: { 0: link } };
  const brand: DraftStyle = { color: 'var(--accent)' };
  const options: DraftOptions = { customStyleMap: { BRAND: brand } };
  save(fromDraft(draft, options).state);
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
