import { type EditorProps, SelectionToolbar } from 'heroui-editor';
import type { ComponentType } from 'react';
import type { PanelStyleId } from '../../lib/panel-styles.ts';
import { ColorMarkers } from '../../registry/color-markers.tsx';
import { ColorNames, ColorNamesPanel } from '../../registry/color-names.tsx';
import {
  ColorPalette,
  ColorPalettePanel,
} from '../../registry/color-palette.tsx';
import { CommentBubble } from '../../registry/comment-bubble.tsx';
import { CommentMargin } from '../../registry/comment-margin.tsx';
import { CommentSidebar } from '../../registry/comment-sidebar.tsx';
import { EmojiGrid } from '../../registry/emoji-grid.tsx';
import { EmojiList } from '../../registry/emoji-list.tsx';
import { EmojiStrip } from '../../registry/emoji-strip.tsx';
import { EmptyBlocks } from '../../registry/empty-blocks.tsx';
import { EmptyFile } from '../../registry/empty-file.tsx';
import { FindBar } from '../../registry/find-bar.tsx';
import { FindDock } from '../../registry/find-dock.tsx';
import { FindSidebar } from '../../registry/find-sidebar.tsx';
import { ImageBar } from '../../registry/image-bar.tsx';
import { ImageCorner } from '../../registry/image-corner.tsx';
import { ImageDetails } from '../../registry/image-details.tsx';
import { LinkCard } from '../../registry/link-card.tsx';
import { LinkInline } from '../../registry/link-inline.tsx';
import { OutlineBar } from '../../registry/outline-bar.tsx';
import { OutlineLines } from '../../registry/outline-lines.tsx';
import { OutlineTree } from '../../registry/outline-tree.tsx';
import { StatusGoal } from '../../registry/status-goal.tsx';
import { StatusLine } from '../../registry/status-line.tsx';
import { StatusPill } from '../../registry/status-pill.tsx';
import { UploadLine } from '../../registry/upload-line.tsx';
import { UploadList } from '../../registry/upload-list.tsx';
import { UploadThumbnails } from '../../registry/upload-thumbnails.tsx';
import { demoUpload } from './demo-upload.ts';
import { OpenBlockMenu } from './open-block-menu.tsx';
import {
  SampleFaces,
  SampleMenu,
  SamplePeople,
  SampleTabs,
  SampleTemplates,
} from './sample-panels.tsx';

/** The page stores nothing; it only shows how saving looks. */
const pretendToSave = () => new Promise((resolve) => setTimeout(resolve, 900));

const panels: Record<PanelStyleId, ComponentType> = {
  'mention-list': SamplePeople,
  'mention-strip': SampleFaces,
  'mention-tabs': SampleTabs,
  'emoji-grid': EmojiGrid,
  'emoji-list': EmojiList,
  'emoji-strip': EmojiStrip,
  'color-markers': ColorMarkers,
  'image-bar': ImageBar,
  'image-corner': ImageCorner,
  'image-details': ImageDetails,
  'upload-list': UploadList,
  'upload-line': UploadLine,
  'upload-thumbnails': UploadThumbnails,
  'status-line': () => <StatusLine save={pretendToSave} />,
  'status-pill': () => <StatusPill save={pretendToSave} />,
  'status-goal': StatusGoal,
  'empty-blocks': EmptyBlocks,
  'empty-templates': SampleTemplates,
  'empty-file': EmptyFile,
  'color-palette': ColorPalette,
  'color-names': ColorNames,
  'link-card': LinkCard,
  'link-inline': LinkInline,
  'link-picker': SampleMenu,
  'find-bar': FindBar,
  'find-dock': FindDock,
  'find-sidebar': FindSidebar,
  'outline-tree': OutlineTree,
  'outline-bar': OutlineBar,
  'outline-lines': OutlineLines,
  'comment-margin': CommentMargin,
  'comment-sidebar': CommentSidebar,
  'comment-bubble': CommentBubble,
};

/** The `Editor` props that put a panel in place. */
export function panelProps(id: PanelStyleId): Partial<EditorProps> {
  const Panel = panels[id];
  if (id.startsWith('find-'))
    return { findPanel: <Panel />, selectionToolbar: false, toolbar: false };
  if (id === 'color-markers')
    return {
      selectionToolbar: (
        <SelectionToolbar
          data-editor-overlay=""
          className="rounded-xl border border-separator bg-overlay p-1 text-overlay-foreground shadow-overlay"
        >
          <Panel />
        </SelectionToolbar>
      ),
      toolbar: false,
    };
  if (id.startsWith('color-')) {
    const Open = id === 'color-names' ? ColorNamesPanel : ColorPalettePanel;
    return {
      selectionToolbar: <OpenBlockMenu trigger={<Panel />} panel={<Open />} />,
      toolbar: false,
    };
  }
  if (id.startsWith('image-'))
    return { imageToolbar: <Panel />, toolbar: false, uploadImage: demoUpload };
  if (id.startsWith('upload-'))
    return { children: <Panel />, toolbar: false, uploadImage: demoUpload };
  // Selecting words offers the link and comment buttons.
  return { children: <Panel />, toolbar: false };
}
