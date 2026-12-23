/** The blocks of `heroui-editor/blocks`, in the order of the toolbar. */
export const builderBlockIds = [
  'headings',
  'lists',
  'checkLists',
  'links',
  'quotes',
  'codeBlocks',
  'tables',
  'images',
  'dividers',
] as const;

export type BuilderBlockId = (typeof builderBlockIds)[number];
