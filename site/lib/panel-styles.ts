import { isBlockStyleId } from './block-style-groups.ts';

/** Copyable panels, by what they are for. */
export const panelGroups = [
  { id: 'links', styles: ['link-card', 'link-picker', 'link-inline'] },
  { id: 'findPanels', styles: ['find-bar', 'find-dock', 'find-sidebar'] },
  { id: 'outlines', styles: ['outline-tree', 'outline-lines', 'outline-bar'] },
  {
    id: 'commentPanels',
    styles: ['comment-margin', 'comment-sidebar', 'comment-bubble'],
  },
  {
    id: 'mentions',
    styles: ['mention-list', 'mention-tabs', 'mention-strip'],
  },
  {
    id: 'emojis',
    styles: ['emoji-grid', 'emoji-list', 'emoji-strip'],
  },
  {
    id: 'colors',
    styles: ['color-palette', 'color-names', 'color-markers'],
  },
  {
    id: 'imagePanels',
    styles: ['image-bar', 'image-corner', 'image-details'],
  },
  {
    id: 'uploads',
    styles: ['upload-list', 'upload-line', 'upload-thumbnails'],
  },
  {
    id: 'statuses',
    styles: ['status-line', 'status-pill', 'status-goal'],
  },
  {
    id: 'emptyPanels',
    styles: ['empty-blocks', 'empty-templates', 'empty-file'],
  },
] as const;

export type PanelStyleId = (typeof panelGroups)[number]['styles'][number];

const panelIds: readonly string[] = panelGroups.flatMap(({ styles }) => styles);

export function isPanelStyle(id: string): id is PanelStyleId {
  return panelIds.includes(id);
}

/** Version of `heroui-editor` that first had the parts a style is built on. */
export function requiredVersion(id: string) {
  // Names of 0.9, such as `EditorButton` and `getBlockText`.
  if (
    /^(selection-)?toolbar-|^(basic-editor|code-filename|quote-card)$/.test(id)
  )
    return '0.9.0';
  // These know that a picture can stand in a row, or open the large view.
  if (/^image-(bar|corner|details|figure)$/.test(id)) return '0.8.0';
  // Their colors and distances follow the page around the editor.
  if (/^(outline-tree|find-sidebar|comment-(margin|sidebar))$/.test(id))
    return '0.8.0';
  if (/^(image-side|upload-.+)$/.test(id)) return '0.7.0';
  if (id.startsWith('slash-menu-')) return '0.6.0';
  if (/^(link|find|outline|comment)-/.test(id) || isBlockStyleId(id))
    return '0.3.0';
  return isPanelStyle(id) ? '0.6.0' : '0.2.0';
}
