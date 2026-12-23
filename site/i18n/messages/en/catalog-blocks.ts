import { agentPrompts } from '../../../lib/agent-prompts.ts';

export const blockMeta = {
  'click-to-edit': {
    title: 'Click to edit',
    description:
      'Edit a note in place without opening a form: save your changes or cancel to restore the original, and Escape returns focus to the trigger.',
  },
  'sheet-editor': {
    title: 'Sheet editor',
    description:
      'Edit a project brief in a slide-over side panel without leaving the page: save it in one call, or press Escape to discard the draft.',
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
  'block-contents': {
    title: 'Table of contents',
    description: 'The headings of the document as links. It writes itself.',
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
  'block-gallery': {
    title: 'Pictures',
    description: 'Pictures in a grid, one by one, or before and after.',
  },
  'block-chart': {
    title: 'Chart',
    description: 'Bars, lines or shares, with the numbers in a small table.',
  },
  'block-stats': {
    title: 'Numbers',
    description: 'Large numbers, each with a line that says what it counts.',
  },
  'block-pros-cons': {
    title: 'Pros and cons',
    description: 'What speaks for something and against it, point by point.',
  },
  'block-people': {
    title: 'People',
    description: 'Names with a picture and a few words: a team or authors.',
  },
  'block-audio': {
    title: 'Audio',
    description: 'Plays a file from an address, with speed and skipping.',
  },
  'inline-status': {
    title: 'Status',
    description: 'A status in a sentence, with names and colors of your own.',
  },
  'inline-date': {
    title: 'Date',
    description:
      'A date in a sentence: today, Friday, or how many days are left.',
  },
  'inline-progress': {
    title: 'Progress',
    description: 'How far something is, to drag or press in the sentence.',
  },
  'inline-rating': {
    title: 'Rating',
    description: 'One to five stars in a sentence, or a number or a face.',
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
      'Edit a note in place without opening a form: save your changes or cancel to restore the original, and Escape returns focus to the trigger.',
  },
  'sheet-editor': {
    title: 'Sheet editor',
    description:
      'Edit a project brief in a slide-over side panel without leaving the page: save it in one call, or press Escape to discard the draft.',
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
  samples: {
    paragraph: 'A paragraph is the default block. Press Enter for another one.',
    heading: 'Heading',
    items: ['First item', 'Second item', 'Third item'],
    tasks: ['Done and checked', 'Still open', 'Add your own item'],
    quote: 'A quote is a block, not a styled paragraph.',
    above: 'Content above the rule.',
    below: 'Content below the rule.',
  },
};
