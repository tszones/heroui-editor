import {
  DocumentToolbar,
  Editor,
  EditorAlignmentMenu,
  EditorBlockTypeMenu,
  EditorButton,
  type EditorButtonCommand,
  type EditorButtonFlag,
  EditorColorMenu,
  EditorFontMenu,
  EditorInsertMenu,
  EditorMoreFormatsMenu,
  EditorOutlineMenu,
  EditorSelectionToolbar,
  EditorTableMenu,
  EditorToolbar,
  SelectionCommentButton,
  SelectionLinkButton,
  SelectionMoreMenu,
  SelectionToolbar,
  useDocumentToolbar,
  useSelectionToolbar,
} from 'heroui-editor';
import { Save as SaveIcon } from 'lucide-react';
import { editor, key, save } from './your-app.ts';

// #region EditorToolbar
export const editorWithShortToolbar = (
  <Editor toolbar={<EditorToolbar variant="compact" />} />
);
// #endregion

// #region DocumentToolbar DocumentToolbarProps
const toolbar = (
  <DocumentToolbar className="flex gap-1">
    <EditorBlockTypeMenu />
    <EditorButton command="bold">B</EditorButton>
  </DocumentToolbar>
);
export const editorWithOwnToolbar = <Editor toolbar={toolbar} />;
// #endregion

// #region useDocumentToolbar DocumentToolbarState
export function LinkButton() {
  const { toggleLink, isLinkOpen } = useDocumentToolbar();
  return (
    <button type="button" aria-pressed={isLinkOpen} onClick={toggleLink}>
      Link
    </button>
  );
}
// #endregion

// #region EditorButton EditorButtonProps
export const saveButton = (
  <EditorButton
    label="Save"
    onPress={(editor) => save(editor.getEditorState().toJSON())}
  >
    <SaveIcon className="size-4" />
  </EditorButton>
);
// #endregion

// #region EditorButtonCommand
const commands: Record<string, EditorButtonCommand> = {
  B: 'bold',
  '↶': 'undo',
};
export const buttons = Object.entries(commands).map(([text, command]) => (
  <EditorButton key={command} command={command}>
    {text}
  </EditorButton>
));
// #endregion

// #region EditorButtonFlag
const inCode: EditorButtonFlag = ({ selection }) => selection.block === 'code';
export const addNote = (
  <EditorButton label="Note" isDisabled={inCode} onPress={() => save('note')}>
    Note
  </EditorButton>
);
// #endregion

// #region EditorBlockTypeMenu
export const blockTypes = <EditorBlockTypeMenu />;
// #endregion

// #region EditorFontMenu
export const fontSizes = <EditorFontMenu property="fontSize" />;
// #endregion

// #region EditorColorMenu
export const colors = <EditorColorMenu />;
// #endregion

// #region EditorAlignmentMenu
export const alignment = <EditorAlignmentMenu />;
// #endregion

// #region EditorMoreFormatsMenu
export const moreFormats = <EditorMoreFormatsMenu />;
// #endregion

// #region EditorInsertMenu
export const inserts = <EditorInsertMenu />;
// #endregion

// #region EditorTableMenu
export const table = <EditorTableMenu />;
// #endregion

// #region EditorOutlineMenu
export const outline = <EditorOutlineMenu />;
// #endregion

// #region SelectionToolbar SelectionToolbarProps SelectionToolbarAlign SelectionToolbarPlacement
const selectionToolbar = (
  <SelectionToolbar className="flex gap-1 bg-overlay p-1" placement="below">
    <EditorButton command="bold">B</EditorButton>
    <SelectionLinkButton />
  </SelectionToolbar>
);
export const editorWithOwnSelectionToolbar = (
  <Editor selectionToolbar={selectionToolbar} />
);
// #endregion

// #region useSelectionToolbar SelectionToolbarState SelectionToolbarSide SelectionTools
export function SuggestButton() {
  const { can, openSuggestion } = useSelectionToolbar();
  return can.suggest ? (
    <button type="button" onClick={openSuggestion}>
      Suggest
    </button>
  ) : null;
}
// #endregion

// #region SelectionLinkButton
export const link = <SelectionLinkButton />;
// #endregion

// #region SelectionCommentButton
export const comment = <SelectionCommentButton />;
// #endregion

// #region SelectionMoreMenu
export const scripts = (
  <SelectionMoreMenu formats={['subscript', 'superscript']} />
);
// #endregion

// #region EditorSelectionToolbar
export const defaultWithButton = (
  <Editor
    selectionToolbar={<EditorSelectionToolbar start={<SuggestButton />} />}
  />
);
// #endregion
