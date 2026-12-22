import {
  DocumentToolbar,
  EditorColorMenu,
  EditorToggleButton,
  ToolbarItem,
  ToolbarRow,
  ToolbarSeparator,
} from 'heroui-editor';
import { Bold } from 'lucide-react';

// #region ToolbarRow ToolbarItem ToolbarItemProps ToolbarSeparator
export const shortToolbar = (
  <DocumentToolbar>
    <ToolbarRow>
      <ToolbarItem name="bold" priority={1}>
        <EditorToggleButton command="bold">
          <Bold />
        </EditorToggleButton>
      </ToolbarItem>
      <ToolbarSeparator />
      <ToolbarItem name="colors">
        <EditorColorMenu />
      </ToolbarItem>
    </ToolbarRow>
  </DocumentToolbar>
);
// #endregion
