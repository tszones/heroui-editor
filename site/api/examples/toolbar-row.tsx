import {
  DocumentToolbar,
  EditorButton,
  EditorColorMenu,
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
        <EditorButton command="bold">
          <Bold />
        </EditorButton>
      </ToolbarItem>
      <ToolbarSeparator />
      <ToolbarItem name="colors">
        <EditorColorMenu />
      </ToolbarItem>
    </ToolbarRow>
  </DocumentToolbar>
);
// #endregion
