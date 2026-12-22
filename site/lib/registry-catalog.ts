import { componentStyles } from '../i18n/messages/en/components.ts';
import { freeBlocks } from './block-catalog.ts';
import { styleIds } from './component-styles.ts';

export const registryCli = 'shadcn@4.21.4';
export const editorFiles = [
  'basic-editor',
  'format-toolbar',
  ...styleIds,
] as const;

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

export function installCommand(name: RegistryName, origin: string) {
  return 'bunx --bun ' + registryCli + ' add ' + origin + registryPath(name);
}
