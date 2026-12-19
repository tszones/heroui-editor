export const proPrice = '$29';

/** Only public samples belong in this tree, including the simplified previews. */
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
    access: 'preview',
    description: 'Edit the front and back independently, then test the card.',
    planned:
      'Batch review, checks for missing or duplicate cards and Anki export.',
  },
  {
    id: 'workspace',
    title: 'Document workspace',
    access: 'preview',
    description:
      'Switch between focused writing and a full toolbar without losing your edits.',
    planned: 'Draft recovery, save conflict handling and version restore.',
  },
  {
    id: 'email-editor',
    title: 'Email template editor',
    access: 'preview',
    description:
      'Edit the subject, preheader and body with variables, preview the email-safe layout, then export HTML or plain text.',
    planned: 'Saved templates, brand presets and sending provider hooks.',
  },
] as const;

export type BlockEntry = (typeof blockCatalog)[number];
export const freeBlocks = blockCatalog.filter((item) => item.access === 'free');
export const proPreviews = blockCatalog.filter(
  (item) => item.access === 'preview'
);

export function findBlock(slug?: string) {
  if (slug === undefined) return blockCatalog[0];
  return blockCatalog.find((item) => item.id === slug);
}
