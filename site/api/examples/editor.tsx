import {
  cn,
  defaultEditorVariants,
  Editor,
  type EditorCanvas,
  type EditorChangeDetails,
  EditorLabelProvider,
  type EditorMessagesOverride,
  EditorMessagesProvider,
  EditorStatusBar,
  type EditorVariants,
  editorTheme,
  floatingToolbarEditorVariants,
  headingEditorVariants,
  herouiEditorExtension,
  type ImageUploader,
  type LocalizedText,
  localizedText,
  resolveEditorVariants,
  type SuggestionMenuDefinition,
  SuggestionMenus,
  slashMenuEditorVariants,
  type ToolbarPosition,
  type ToolbarVariant,
  tableEditorVariants,
  useDocumentStats,
  useEditorEditable,
  useEditorMessages,
  useEditorSelector,
  useLocalizedText,
  useSelectionState,
} from 'heroui-editor';
import { useLexicalComposerContext } from 'heroui-editor/runtime';
import { save, show } from './your-app.ts';

// #region Editor EditorProps
export function NoteEditor() {
  return <Editor ariaLabel="Note" onChange={(state) => save(state)} />;
}
// #endregion

// #region EditorChangeDetails
export function onChangeDetails({ text, isEmpty }: EditorChangeDetails) {
  if (!isEmpty) save(text);
}
// #endregion

// #region ImageUploader
export const uploadImage: ImageUploader = async (file, signal) => {
  const response = await fetch('/images', {
    method: 'POST',
    body: file,
    signal,
  });
  return response.text();
};
// #endregion

// #region SuggestionMenuDefinition SuggestionMenuContext SuggestionMenuItem
const menus: SuggestionMenuDefinition[] = [
  {
    trigger: '#',
    items: ({ query }) =>
      ['bug', 'idea']
        .filter((title) => title.startsWith(query))
        .map((title) => ({ title, command: () => show(title) })),
  },
];
// #endregion

// #region SuggestionMenus SuggestionMenusProps
export const editorWithTags = (
  <Editor>
    <SuggestionMenus menus={menus} />
  </Editor>
);
// #endregion

// #region EditorStatusBar
export const editorWithCounts = (
  <Editor>
    <EditorStatusBar maxLength={500} />
  </Editor>
);
// #endregion

// #region useDocumentStats DocumentStats
export function WordCount() {
  const { words } = useDocumentStats();
  return <span>{words} words</span>;
}
// #endregion

// #region useSelectionState SelectionState SelectionKind
export function CurrentBlock() {
  const { selection } = useSelectionState();
  return <span>{selection.block}</span>;
}
// #endregion

// #region useEditorSelector EditorControlState
export function UndoHint() {
  const canUndo = useEditorSelector((state) => state.canUndo);
  return canUndo ? <span>Press Ctrl+Z to undo</span> : null;
}
// #endregion

// #region useEditorEditable
export function ReadOnlyNote() {
  return useEditorEditable() ? null : <p>Read only</p>;
}
// #endregion

// #region EditorMessagesOverride EditorMessages
const german: EditorMessagesOverride = {
  commands: { undo: 'Rückgängig', redo: 'Wiederholen' },
};
// #endregion

// #region EditorMessagesProvider
export const germanEditors = (
  <EditorMessagesProvider messages={german}>
    <Editor />
  </EditorMessagesProvider>
);
// #endregion

// #region useEditorMessages
export function UndoLabel() {
  return useEditorMessages().commands.undo;
}
// #endregion

// #region EditorLabelProvider
export const namedEditor = (
  <EditorLabelProvider label="Answer 2">
    <Editor />
  </EditorLabelProvider>
);
// #endregion

// #region LocalizedText localizedText
const zebra: LocalizedText = { en: 'Zebra', de: 'Zebrastreifen' };
export const label = localizedText(zebra, 'de-AT');
// #endregion

// #region useLocalizedText
export function StyleName() {
  return useLocalizedText()(zebra);
}
// #endregion

// #region EditorVariants
const variants: EditorVariants = { table: 'striped', heading: 'editorial' };
export const articleEditor = <Editor variants={variants} />;
// #endregion

export function variantValues() {
  // #region defaultEditorVariants
  show(defaultEditorVariants.table);
  // #endregion
  // #region resolveEditorVariants
  const variants = resolveEditorVariants(JSON.parse('{ "table": "card" }'));
  // #endregion
  // #region tableEditorVariants TableEditorVariant
  show(tableEditorVariants.map((name) => ({ table: name })));
  // #endregion
  // #region headingEditorVariants HeadingEditorVariant
  show(headingEditorVariants.map((name) => ({ heading: name })));
  // #endregion
  // #region floatingToolbarEditorVariants FloatingToolbarEditorVariant
  show(
    floatingToolbarEditorVariants.map((name) => ({ floatingToolbar: name }))
  );
  // #endregion
  // #region slashMenuEditorVariants SlashMenuEditorVariant
  show(slashMenuEditorVariants.map((name) => ({ slashMenu: name })));
  // #endregion
  return variants;
}

// #region EditorCanvas
const canvas: EditorCanvas = 'surface';
export const cardEditor = <Editor canvas={canvas} />;
// #endregion

// #region ToolbarPosition ToolbarVariant
const position: ToolbarPosition = 'bottom';
const variant: ToolbarVariant = 'compact';
export const chatEditor = (
  <Editor toolbar={variant} toolbarPosition={position} />
);
// #endregion

// #region editorTheme
export const paragraph = <p className={editorTheme.paragraph}>Like the text</p>;
// #endregion

// #region herouiEditorExtension
export function ExtensionName() {
  const [editor] = useLexicalComposerContext();
  return editor.isEditable() ? herouiEditorExtension.name : null;
}
// #endregion

// #region cn
export const title = (isOpen: boolean) => (
  <h2 className={cn('font-medium', isOpen && 'text-accent')}>Notes</h2>
);
// #endregion
