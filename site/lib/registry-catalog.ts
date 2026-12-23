import { componentStyles } from '../i18n/messages/en/components.ts';
import { templateStyles } from '../i18n/messages/en/templates.ts';
import { freeBlocks } from './block-catalog.ts';
import { styleIds } from './component-styles.ts';
import { inlineChips, inlineParts } from './inline-chips.ts';
import { readyBlocks, readyParts } from './ready-blocks.ts';
import {
  type TemplateId,
  templateIds,
  templateTitle,
} from './template-groups.ts';

export const registryCli = 'shadcn@4.21.4';
/** Made with `defineBlock`, `defineCommand` and `defineTrigger`, to copy and change. */
export const ownExtensions = [
  {
    id: 'block-product',
    name: 'productCard',
    title: 'Product card',
    description: 'Search a shop and keep the product in the document.',
  },
  {
    id: 'block-poll',
    name: 'poll',
    title: 'Quick poll',
    description: 'A question with answers that readers can vote on.',
  },
  {
    id: 'block-ticket',
    name: 'ticket',
    title: 'Ticket',
    description: 'Type a ticket number and it becomes a card.',
  },
  {
    id: 'command-today',
    name: 'today',
    title: 'Today',
    description: 'A menu item, a toolbar button and a shortcut for the date.',
  },
  {
    id: 'trigger-variables',
    name: 'variables',
    title: 'Variables',
    description: 'Type {{ to choose a variable from a menu.',
  },
  ...readyBlocks,
  ...inlineChips,
] as const;

export const editorFiles = [
  'basic-editor',
  'format-toolbar',
  ...ownExtensions.map(({ id }) => id),
  'audio-player',
  'chart-drawing',
  'inline-panel',
  'inline-statuses',
  'inline-colors',
  'inline-date-words',
  ...styleIds,
  'composer-controls',
  'composer-menus',
  'comment-entry',
  'issue-parts',
  'changelog-release',
  'changelog-editor',
  'email-parts',
  ...templateIds,
] as const;

/** The page people read, and the page to write it on. */
const changelogParts = [
  'changelog-release',
  'changelog-editor',
  'composer-controls',
];

/** Parts a template is built from. They are installed along with it. */
const menuParts = [
  'composer-controls',
  'composer-menus',
  'emoji-grid',
  'mention-list',
];

const templateParts: Record<TemplateId, readonly string[]> = {
  'chat-input': ['composer-controls'],
  'chat-input-line': ['composer-controls'],
  'chat-input-channel': menuParts,
  'comment-box': ['comment-entry', ...menuParts],
  'comment-thread': ['comment-entry', 'composer-controls'],
  'comment-plain': ['comment-entry', 'composer-controls'],
  'issue-page': ['issue-parts'],
  'issue-form': ['issue-parts', 'composer-controls'],
  'issue-quick': ['issue-parts', 'composer-controls'],
  'changelog-timeline': changelogParts,
  'changelog-versions': changelogParts,
  'changelog-list': changelogParts,
  'email-reply': ['email-parts', 'composer-controls'],
  'email-letter': ['email-parts', 'composer-controls'],
  'email-split': ['email-parts', 'composer-controls'],
};

/** The template itself first, then its parts. */
export const templateFiles = (id: TemplateId): readonly string[] => [
  id,
  ...templateParts[id],
];

/** Each address is self-contained so a local preview never pulls files from production. */
export const registryItems = [
  {
    name: 'basic-editor',
    title: 'Basic editor',
    description:
      'A writing surface with a toolbar you can edit in your project.',
    type: 'registry:block',
    files: ['basic-editor', 'format-toolbar'],
  },
  {
    name: 'format-toolbar',
    title: 'Format toolbar',
    description:
      'Inline formatting and history buttons for an existing editor.',
    type: 'registry:component',
    files: ['format-toolbar'],
  },
  ...styleIds.map((id) => ({
    name: id,
    title: componentStyles.names[id],
    description: componentStyles.descriptions[id],
    type: 'registry:component',
    files: [id],
  })),
  ...templateIds.map((id) => ({
    name: id,
    title: templateTitle(id, templateStyles),
    description: templateStyles.descriptions[id],
    type: 'registry:block',
    files: templateFiles(id),
  })),
  ...ownExtensions.map(({ id, title, description }) => ({
    name: id,
    title,
    description,
    type: 'registry:block',
    files: [id, ...(readyParts[id] ?? inlineParts[id] ?? [])],
  })),
  ...freeBlocks.map(({ id, title, description }) => ({
    name: id,
    title,
    description,
    type: 'registry:block',
    files: [id],
  })),
] as const;

export type RegistryName = (typeof registryItems)[number]['name'];

export function registryPath(name: RegistryName) {
  return '/r/' + name + '.json';
}

export function installCommand(
  names: RegistryName | readonly RegistryName[],
  origin: string
) {
  const urls = [names].flat().map((name) => origin + registryPath(name));
  return `bunx --bun ${registryCli} add ${urls.join(' ')}`;
}
