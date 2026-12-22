/**
 * Only public samples belong in this tree. Retired demos keep their address
 * for old links and are listed nowhere.
 */
export const blockCatalog = [
  {
    id: 'click-to-edit',
    title: 'Click to edit',
    access: 'free',
    description:
      'Edit a note in place. Save your changes or cancel to restore the original.',
  },
  {
    id: 'sheet-editor',
    title: 'Sheet editor',
    access: 'free',
    description:
      'Edit a project brief in a side panel without leaving the page.',
  },
  {
    id: 'flashcards',
    title: 'Flashcard editor',
    access: 'retired',
    description: 'Edit the front and back independently, then test the card.',
  },
  {
    id: 'workspace',
    title: 'Document workspace',
    access: 'retired',
    description:
      'Switch between focused writing and a full toolbar without losing your edits.',
  },
  {
    id: 'email-editor',
    title: 'Email template editor',
    access: 'retired',
    description:
      'Edit the subject, preheader and body with variables, preview the email-safe layout, then export HTML or plain text.',
  },
] as const;

export type BlockEntry = (typeof blockCatalog)[number];
export const freeBlocks = blockCatalog.filter((item) => item.access === 'free');
export const retiredBlocks = blockCatalog.filter(
  (item) => item.access === 'retired'
);

export function findBlock(slug?: string) {
  if (slug === undefined) return blockCatalog[0];
  return blockCatalog.find((item) => item.id === slug);
}
