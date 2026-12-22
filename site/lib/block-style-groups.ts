/** Styles of the blocks in a text. `block` is their key in `blockStyles`. */
export const blockStyleGroups = [
  {
    id: 'tables',
    block: 'table',
    styles: [
      'table-grid',
      'table-lines',
      'table-zebra',
      'table-focus',
      'table-card-rows',
      'table-three-line',
      'table-card-wall',
    ],
  },
  {
    id: 'codeBlocks',
    block: 'code',
    styles: [
      'code-plain',
      'code-filename',
      'code-tabs',
      'code-terminal',
      'code-diff',
      'code-result',
      'code-bare',
    ],
  },
  {
    id: 'callouts',
    block: 'callout',
    styles: [
      'callout-soft',
      'callout-titled',
      'callout-label',
      'callout-banner',
      'callout-aside',
    ],
  },
  {
    id: 'quotes',
    block: 'quote',
    styles: ['quote-line', 'quote-center', 'quote-card'],
  },
  {
    id: 'checklists',
    block: 'check',
    styles: ['check-plain', 'check-progress', 'check-board'],
  },
  {
    id: 'numberedLists',
    block: 'number',
    styles: ['number-plain', 'number-steps', 'number-cards'],
  },
  {
    id: 'dividers',
    block: 'divider',
    styles: ['divider-line', 'divider-title', 'divider-page'],
  },
  {
    id: 'sections',
    block: 'collapsible',
    styles: ['collapsible-box', 'collapsible-question', 'collapsible-preview'],
  },
  {
    id: 'images',
    block: 'image',
    styles: ['image-plain', 'image-figure', 'image-side'],
  },
  {
    // `links` is the group of link panels on the same page.
    id: 'embeds',
    block: 'embed',
    styles: ['embed-card', 'embed-row', 'embed-button'],
  },
] as const;

export type BlockStyleId = (typeof blockStyleGroups)[number]['styles'][number];

/** The `blockStyles` key of a block style. */
export function styledBlock(id: BlockStyleId) {
  const group = blockStyleGroups.find(({ styles }) =>
    styles.some((style) => style === id)
  );
  if (!group) throw new Error('Unknown block style: ' + id);
  return group.block;
}

export function isBlockStyleId(id: string): id is BlockStyleId {
  return blockStyleGroups.some(({ styles }) =>
    styles.some((style) => style === id)
  );
}
