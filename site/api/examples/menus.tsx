import {
  ChecklistCheckboxLayer,
  CodeBlockControls,
  Editor,
  EditorOverlayScope,
  EditorPanel,
  SlashMenu,
  SlashMenuList,
  SlashMenuOption,
  SlashMenuPopover,
  SlashMenuSection,
  selectBlocks,
  useDocumentOutline,
  useSlashMenu,
} from 'heroui-editor';
import { editor, key } from './your-app.ts';

// #region SlashMenuPopover SlashMenuPlacement
function OwnSlashMenu() {
  const { items } = useSlashMenu();
  return (
    <SlashMenuPopover className="bg-overlay p-1" placement="caret">
      <SlashMenuList>
        {items.map((item) => (
          <SlashMenuOption key={item.id} item={item}>
            {item.label}
          </SlashMenuOption>
        ))}
      </SlashMenuList>
    </SlashMenuPopover>
  );
}
export const editorWithOwnSlashMenu = <Editor slashMenu={<OwnSlashMenu />} />;
// #endregion

// #region useSlashMenu SlashMenuState SlashMenuItem
export function SlashHint() {
  const { active, query } = useSlashMenu();
  return <p>{active ? active.hint : `Nothing for ${query}`}</p>;
}
// #endregion

// #region SlashMenuSection SlashMenuGroup SlashMenuGroupId
export function SlashGroups() {
  return useSlashMenu().groups.map(({ id, label, items }) => (
    <SlashMenuSection key={id} label={label}>
      {items.map((item) => (
        <SlashMenuOption key={item.id} item={item}>
          {item.label}
        </SlashMenuOption>
      ))}
    </SlashMenuSection>
  ));
}
// #endregion

// #region SlashMenuList
export const list = <SlashMenuList className="max-h-72 overflow-auto" />;
// #endregion

// #region SlashMenuOption
export function FirstOption() {
  const [first] = useSlashMenu().items;
  return first ? (
    <SlashMenuOption item={first}>{first.label}</SlashMenuOption>
  ) : null;
}
// #endregion

// #region SlashMenu
export const slashMenu = (
  <SlashMenu>
    <OwnSlashMenu />
  </SlashMenu>
);
// #endregion

// #region useDocumentOutline DocumentOutline OutlineEntry
export function Contents() {
  const { entries, activeKey, goTo } = useDocumentOutline(editor);
  return entries.map(({ key, text }) => (
    <button
      key={key}
      type="button"
      aria-current={key === activeKey}
      onClick={() => goTo(key)}
    >
      {text}
    </button>
  ));
}
// #endregion

// #region EditorPanel EditorPanelProps EditorPanelSide
export const editorWithNotes = (
  <Editor>
    <EditorPanel side="end" aria-label="Notes" className="w-64 p-4">
      <button type="button" onClick={() => selectBlocks(editor, [key])}>
        Show the block
      </button>
    </EditorPanel>
  </Editor>
);
// #endregion

// #region EditorOverlayScope
export const galleryEditor = (
  <EditorOverlayScope recentBlocks={['h2', 'table']}>
    <Editor slashMenu={<OwnSlashMenu />} />
  </EditorOverlayScope>
);
// #endregion

// #region ChecklistCheckboxLayer
export const checkboxes = <ChecklistCheckboxLayer />;
// #endregion

// #region CodeBlockControls
export const codeHeaders = <CodeBlockControls />;
// #endregion
