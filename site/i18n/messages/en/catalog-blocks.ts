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
  },
  workspace: {
    title: 'Document workspace',
    description:
      'Switch between focused writing and a full toolbar without losing your edits.',
  },
  'email-editor': {
    title: 'Email template editor',
    description:
      'Edit the subject, preheader and body with variables, preview the email-safe layout, then export HTML or plain text.',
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
  'block-buttons': {
    title: 'Buttons',
    description: 'One or more buttons that open a link.',
  },
  'block-steps': {
    title: 'Steps',
    description: 'Numbered steps with a title and any content below it.',
  },
  'block-timeline': {
    title: 'Timeline',
    description: 'Dates with a title and any content: history or changelog.',
  },
  'block-faq': {
    title: 'Questions and answers',
    description: 'Questions whose answers readers can open one by one.',
  },
  'block-product': {
    title: 'Product card',
    description: 'Search a shop and keep the product in the document.',
  },
  'block-poll': {
    title: 'Quick poll',
    description: 'A question with answers that readers can vote on.',
  },
  'block-ticket': {
    title: 'Ticket',
    description: 'Type a ticket number and it becomes a card.',
  },
  'command-today': {
    title: 'Today',
    description: 'A menu item, a toolbar button and a shortcut for the date.',
  },
  'trigger-variables': {
    title: 'Variables',
    description: 'Type {{ to choose a variable from a menu.',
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
