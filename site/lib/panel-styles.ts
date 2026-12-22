import { isBlockStyleId } from './block-style-groups.ts';

/** Copyable panels: links, find and replace, outline and comments. */
export const panelGroups = [
  { id: 'links', styles: ['link-card', 'link-picker', 'link-inline'] },
  { id: 'findPanels', styles: ['find-bar', 'find-dock', 'find-sidebar'] },
  { id: 'outlines', styles: ['outline-tree', 'outline-lines', 'outline-bar'] },
  {
    id: 'commentPanels',
    styles: ['comment-margin', 'comment-sidebar', 'comment-bubble'],
  },
] as const;

export type PanelStyleId = (typeof panelGroups)[number]['styles'][number];

const panelIds: readonly string[] = panelGroups.flatMap(({ styles }) => styles);

export function isPanelStyle(id: string): id is PanelStyleId {
  return panelIds.includes(id);
}

/** Version of `heroui-editor` that first had the parts a style is built on. */
export function requiredVersion(id: string) {
  return isPanelStyle(id) || isBlockStyleId(id) ? '0.3.0' : '0.2.0';
}
