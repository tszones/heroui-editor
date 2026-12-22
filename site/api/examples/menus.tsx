import {
  ChecklistCheckboxLayer,
  CodeBlockControls,
  Editor,
  EditorOverlayScope,
  EditorPanel,
  EditorSlashMenu,
  type SlashMenuGroup,
  type SlashMenuPlacement,
  selectBlocks,
  TriggerMenuList,
  TriggerMenuOption,
  TriggerMenuPopover,
  TriggerMenuSection,
  useDocumentOutline,
  useSlashMenu,
} from 'heroui-editor';
import { editor, key } from './your-app.ts';

// #region SlashMenuPlacement
const placement: SlashMenuPlacement = 'center';
function OwnSlashMenu() {
  const { items } = useSlashMenu();
  return (
    <TriggerMenuPopover className="bg-overlay p-1" placement={placement}>
      <TriggerMenuList>
        {items.map((item) => (
          <TriggerMenuOption key={item.id} item={item}>
            {item.label}
          </TriggerMenuOption>
        ))}
      </TriggerMenuList>
    </TriggerMenuPopover>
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

// #region SlashMenuGroup SlashMenuGroupId
export function SlashGroups() {
  return useSlashMenu().groups.map(({ id, label, items }: SlashMenuGroup) => (
    <TriggerMenuSection key={id} label={label}>
      {items.map((item) => (
        <TriggerMenuOption key={item.id} item={item}>
          {item.label}
        </TriggerMenuOption>
      ))}
    </TriggerMenuSection>
  ));
}
// #endregion

// #region EditorSlashMenu
export const slashMenu = (
  <EditorSlashMenu>
    <OwnSlashMenu />
  </EditorSlashMenu>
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
