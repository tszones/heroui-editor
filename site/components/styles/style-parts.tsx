import type { EditorProps } from 'heroui-editor';
import type { ComponentType } from 'react';
import type {
  BlockMenuStyleId,
  ControlStyleId,
  DocumentToolbarStyleId,
  SlashStyleId,
  ToolbarStyleId,
} from '../../lib/component-styles.ts';
import { isPanelStyle } from '../../lib/panel-styles.ts';
import {
  BlockMenuGrid,
  BlockMenuGridPanel,
} from '../../registry/block-menu-grid.tsx';
import {
  BlockMenuGrouped,
  BlockMenuGroupedPanel,
} from '../../registry/block-menu-grouped.tsx';
import {
  BlockMenuList,
  BlockMenuListPanel,
} from '../../registry/block-menu-list.tsx';
import {
  BlockMenuPreview,
  BlockMenuPreviewPanel,
} from '../../registry/block-menu-preview.tsx';
import {
  BlockMenuSearch,
  BlockMenuSearchPanel,
} from '../../registry/block-menu-search.tsx';
import { BottomBarSelectionToolbar } from '../../registry/selection-toolbar-bottom-bar.tsx';
import { IconMenusSelectionToolbar } from '../../registry/selection-toolbar-icon-menus.tsx';
import { InverseSelectionToolbar } from '../../registry/selection-toolbar-inverse.tsx';
import { MinimalSelectionToolbar } from '../../registry/selection-toolbar-minimal.tsx';
import { ReviewSelectionToolbar } from '../../registry/selection-toolbar-review.tsx';
import { SideRailSelectionToolbar } from '../../registry/selection-toolbar-side-rail.tsx';
import { StandardSelectionToolbar } from '../../registry/selection-toolbar-standard.tsx';
import { TwoRowSelectionToolbar } from '../../registry/selection-toolbar-two-row.tsx';
import { CategoriesSlashMenu } from '../../registry/slash-menu-categories.tsx';
import { GridSlashMenu } from '../../registry/slash-menu-grid.tsx';
import { GroupedSlashMenu } from '../../registry/slash-menu-grouped.tsx';
import { ListSlashMenu } from '../../registry/slash-menu-list.tsx';
import { PaletteSlashMenu } from '../../registry/slash-menu-palette.tsx';
import { PreviewSlashMenu } from '../../registry/slash-menu-preview.tsx';
import { CompactToolbar } from '../../registry/toolbar-compact.tsx';
import { DocumentStyleToolbar } from '../../registry/toolbar-document.tsx';
import { FullToolbar } from '../../registry/toolbar-full.tsx';
import { IslandToolbar } from '../../registry/toolbar-island.tsx';
import { LabeledToolbar } from '../../registry/toolbar-labeled.tsx';
import { SwipeToolbar } from '../../registry/toolbar-swipe.tsx';
import { OpenBlockMenu } from './open-block-menu.tsx';
import { panelProps } from './panel-parts.tsx';

const toolbars: Record<ToolbarStyleId, ComponentType> = {
  'selection-toolbar-standard': StandardSelectionToolbar,
  'selection-toolbar-icon-menus': IconMenusSelectionToolbar,
  'selection-toolbar-two-row': TwoRowSelectionToolbar,
  'selection-toolbar-inverse': InverseSelectionToolbar,
  'selection-toolbar-review': ReviewSelectionToolbar,
  'selection-toolbar-side-rail': SideRailSelectionToolbar,
  'selection-toolbar-bottom-bar': BottomBarSelectionToolbar,
  'selection-toolbar-minimal': MinimalSelectionToolbar,
};

const blockMenus: Record<
  BlockMenuStyleId,
  { Trigger: ComponentType; Panel: ComponentType }
> = {
  'block-menu-list': { Trigger: BlockMenuList, Panel: BlockMenuListPanel },
  'block-menu-preview': {
    Trigger: BlockMenuPreview,
    Panel: BlockMenuPreviewPanel,
  },
  'block-menu-grid': { Trigger: BlockMenuGrid, Panel: BlockMenuGridPanel },
  'block-menu-search': {
    Trigger: BlockMenuSearch,
    Panel: BlockMenuSearchPanel,
  },
  'block-menu-grouped': {
    Trigger: BlockMenuGrouped,
    Panel: BlockMenuGroupedPanel,
  },
};

const slashMenus: Record<SlashStyleId, ComponentType> = {
  'slash-menu-list': ListSlashMenu,
  'slash-menu-grouped': GroupedSlashMenu,
  'slash-menu-preview': PreviewSlashMenu,
  'slash-menu-grid': GridSlashMenu,
  'slash-menu-categories': CategoriesSlashMenu,
  'slash-menu-palette': PaletteSlashMenu,
};

const documentToolbars: Record<DocumentToolbarStyleId, ComponentType> = {
  'toolbar-full': FullToolbar,
  'toolbar-compact': CompactToolbar,
  'toolbar-document': DocumentStyleToolbar,
  'toolbar-labeled': LabeledToolbar,
  'toolbar-island': IslandToolbar,
  'toolbar-swipe': SwipeToolbar,
};

const has = <Id extends string>(
  record: Record<Id, unknown>,
  id: string
): id is Id => id in record;

type StyleProps = Pick<
  EditorProps,
  | 'children'
  | 'findPanel'
  | 'selectionToolbar'
  | 'slashMenu'
  | 'toolbar'
  | 'toolbarPosition'
>;

/** The `Editor` props that put a style in place. */
export function styleProps(id: ControlStyleId): StyleProps {
  if (isPanelStyle(id)) return panelProps(id);
  if (has(toolbars, id)) {
    const Toolbar = toolbars[id];
    return { selectionToolbar: <Toolbar key={id} />, toolbar: false };
  }
  if (has(slashMenus, id)) {
    const Menu = slashMenus[id];
    return { slashMenu: <Menu />, selectionToolbar: false, toolbar: false };
  }
  if (has(documentToolbars, id)) {
    const Toolbar = documentToolbars[id];
    const atBottom = id === 'toolbar-island' || id === 'toolbar-swipe';
    return {
      selectionToolbar: false,
      toolbar: <Toolbar />,
      toolbarPosition: atBottom ? 'bottom' : 'top',
    };
  }
  const { Trigger, Panel } = blockMenus[id];
  return {
    selectionToolbar: <OpenBlockMenu trigger={<Trigger />} panel={<Panel />} />,
    toolbar: false,
  };
}
