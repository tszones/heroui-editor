import { agentPrompts } from '../../../lib/agent-prompts.ts';

export const blockMeta = {
  'click-to-edit': {
    title: 'Click to edit',
    description:
      'Edit a note in place. Save your changes or cancel to restore the original.',
  },
  'sheet-editor': {
    title: 'Sheet editor',
    description:
      'Edit a project brief in a side panel without leaving the page.',
  },
  flashcards: {
    title: 'Flashcard editor',
    description: 'Edit the front and back independently, then test the card.',
    planned:
      'Batch review, checks for missing or duplicate cards and Anki export.',
  },
  workspace: {
    title: 'Document workspace',
    description:
      'Switch between focused writing and a full toolbar without losing your edits.',
    planned: 'Draft recovery, save conflict handling and version restore.',
  },
  'email-editor': {
    title: 'Email template editor',
    description:
      'Edit the subject, preheader and body with variables, preview the email-safe layout, then export HTML or plain text.',
    planned: 'Saved templates, brand presets and sending provider hooks.',
  },
};

export const registryMeta = {
  'basic-editor': {
    title: 'Basic editor',
    description:
      'A writing surface with a toolbar you can edit in your project.',
  },
  'format-toolbar': {
    title: 'Format toolbar',
    description:
      'Inline formatting and history buttons for an existing editor.',
  },
  'click-to-edit': {
    title: 'Click to edit',
    description:
      'Edit a note in place. Save your changes or cancel to restore the original.',
  },
  'sheet-editor': {
    title: 'Sheet editor',
    description:
      'Edit a project brief in a side panel without leaving the page.',
  },
};

const prompts = Object.fromEntries(
  agentPrompts.map((prompt) => [
    prompt.id,
    { title: prompt.title, text: prompt.text },
  ])
) as Record<
  (typeof agentPrompts)[number]['id'],
  { title: string; text: string }
>;

export const agentPromptsMeta = prompts;

export const blockDemoLabels = {
  defaultShortcut: 'Default',
  titles: {
    paragraph: 'Paragraph',
    'heading-1': 'Heading 1',
    'heading-2': 'Heading 2',
    'heading-3': 'Heading 3',
    'bulleted-list': 'Bulleted list',
    'numbered-list': 'Numbered list',
    checklist: 'Checklist',
    quote: 'Quote',
    divider: 'Divider',
    'code-block': 'Code block',
  },
};
