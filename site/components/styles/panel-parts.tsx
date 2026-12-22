import type { EditorProps } from 'heroui-editor';
import type { ComponentType } from 'react';
import type { PanelStyleId } from '../../lib/panel-styles.ts';
import { CommentBubble } from '../../registry/comment-bubble.tsx';
import { CommentMargin } from '../../registry/comment-margin.tsx';
import { CommentSidebar } from '../../registry/comment-sidebar.tsx';
import { FindBar } from '../../registry/find-bar.tsx';
import { FindDock } from '../../registry/find-dock.tsx';
import { FindSidebar } from '../../registry/find-sidebar.tsx';
import { LinkCard } from '../../registry/link-card.tsx';
import { LinkInline } from '../../registry/link-inline.tsx';
import { LinkPicker } from '../../registry/link-picker.tsx';
import { OutlineBar } from '../../registry/outline-bar.tsx';
import { OutlineLines } from '../../registry/outline-lines.tsx';
import { OutlineTree } from '../../registry/outline-tree.tsx';

const panels: Record<PanelStyleId, ComponentType> = {
  'link-card': LinkCard,
  'link-inline': LinkInline,
  'link-picker': LinkPicker,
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
export function panelProps(
  id: PanelStyleId
): Pick<EditorProps, 'children' | 'findPanel' | 'floatingToolbar' | 'toolbar'> {
  const Panel = panels[id];
  if (id.startsWith('find-'))
    return { findPanel: <Panel />, floatingToolbar: false, toolbar: false };
  // Selecting words offers the link and comment buttons.
  return { children: <Panel />, toolbar: false };
}
