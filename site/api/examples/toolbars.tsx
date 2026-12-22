import {
  DocumentToolbar,
  Editor,
  EditorActionButton,
  EditorAlignmentMenu,
  EditorBlockTypeMenu,
  EditorColorMenu,
  EditorCommandButton,
  EditorFontMenu,
  type EditorFormatCommand,
  EditorInsertMenu,
  EditorMoreFormatsMenu,
  EditorOutlineMenu,
  EditorTableMenu,
  EditorToggleButton,
  EditorToolbar,
  type EditorToolbarAction,
  FloatingToolbar,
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
    <EditorToggleButton command="bold">B</EditorToggleButton>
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

// #region EditorToggleButton
export const bold = <EditorToggleButton command="bold">B</EditorToggleButton>;
// #endregion

// #region EditorFormatCommand
const formats: Record<string, EditorFormatCommand> = { B: 'bold', H2: 'h2' };
export const toggles = Object.entries(formats).map(([text, command]) => (
  <EditorToggleButton key={command} command={command}>
    {text}
  </EditorToggleButton>
));
// #endregion

// #region EditorActionButton
export const undo = <EditorActionButton action="undo">↶</EditorActionButton>;
// #endregion

// #region EditorToolbarAction
const actions: Record<string, EditorToolbarAction> = {
  '↶': 'undo',
  '↷': 'redo',
};
export const history = Object.entries(actions).map(([text, action]) => (
  <EditorActionButton key={action} action={action}>
    {text}
  </EditorActionButton>
));
// #endregion

// #region EditorCommandButton
export const saveButton = (
  <EditorCommandButton
    label="Save"
    onCommand={(editor) => save(editor.getEditorState().toJSON())}
  >
    <SaveIcon className="size-4" />
  </EditorCommandButton>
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
    <EditorToggleButton command="bold">B</EditorToggleButton>
    <SelectionLinkButton />
  </SelectionToolbar>
);
export const editorWithOwnSelectionToolbar = (
  <Editor floatingToolbar={selectionToolbar} />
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

// #region FloatingToolbar
export const defaultWithButton = (
  <Editor floatingToolbar={<FloatingToolbar start={<SuggestButton />} />} />
);
// #endregion
