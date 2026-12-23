import { type Locale, localizePath } from '../i18n/config.ts';
import { messages } from '../i18n/messages/index.ts';
import { styleGroups } from './component-styles.ts';
import { inlineCards, inlineChips } from './inline-chips.ts';
import { readyBlocks, readyCards } from './ready-blocks.ts';
import {
  installCommand,
  type RegistryName,
  registryPath,
} from './registry-catalog.ts';
import { templateGroups } from './template-groups.ts';
import { templateSize } from './template-size.ts';

type Copyable<Id extends string> = {
  title: string;
  path: string;
  groups: readonly { title: string; items: readonly Id[] }[];
  /** Lines before the groups. */
  intro?: readonly string[];
  /** One more line about an item. */
  note?: (id: Id) => string;
  copy: {
    metaDescription: string;
    names: Record<Id, string>;
    descriptions: Record<Id, string>;
  };
};

/** Everything on a page that can be copied, with its source and command. */
function copyableMarkdown<Id extends RegistryName>(
  locale: Locale,
  origin: string,
  { title, path, intro, groups, copy, note }: Copyable<Id>
) {
  const { code } = messages[locale].componentStyles;
  const lines = [
    `# ${title}`,
    '',
    copy.metaDescription,
    '',
    `[${title}](${origin}${localizePath(locale, path)})`,
  ];
  if (intro) lines.push(...intro);
  for (const group of groups) {
    lines.push('', `## ${group.title}`);
    for (const id of group.items)
      lines.push(
        '',
        `### ${copy.names[id]}`,
        '',
        copy.descriptions[id],
        ...(note ? ['', note(id)] : []),
        '',
        `[${code}](${origin}${registryPath(id)})`,
        '',
        '```bash',
        installCommand(id, origin),
        '```'
      );
  }
  return lines.join('\n') + '\n';
}

/** Finished blocks and what stands in a sentence come first, each with the looks it can take. */
function readyMarkdown(locale: Locale, origin: string): string[] {
  const { ready, inline, code } = messages[locale].componentStyles;
  const entry = (id: RegistryName, looks: readonly string[]) => [
    '',
    ...looks.map((look) => `- ${look}`),
    '',
    `[${code}](${origin}${registryPath(id)})`,
    '',
    '```bash',
    installCommand(id, origin),
    '```',
  ];
  return [
    '',
    `## ${ready.group}`,
    ...readyBlocks.flatMap(({ id }) =>
      entry(
        id,
        readyCards
          .filter(({ block }) => block === id)
          .map((card) => ready.names[card.id])
      )
    ),
    '',
    `## ${inline.group}`,
    ...inlineChips.flatMap(({ id }) =>
      entry(
        id,
        inlineCards
          .filter(({ chip }) => chip === id)
          .map((card) => inline.names[card.id])
      )
    ),
  ];
}

export function componentsMarkdown(locale: Locale, origin: string) {
  const { componentStyles: copy, header } = messages[locale];
  return copyableMarkdown(locale, origin, {
    title: header.nav.components,
    path: '/components',
    intro: readyMarkdown(locale, origin),
    groups: styleGroups.map(({ id, styles }) => ({
      title: copy.groups[id],
      items: styles,
    })),
    copy,
  });
}

export function templatesMarkdown(locale: Locale, origin: string) {
  const { header, templateStyles: copy } = messages[locale];
  return copyableMarkdown(locale, origin, {
    title: header.nav.templates,
    path: '/templates',
    groups: templateGroups.map(({ id, looks }) => ({
      title: copy.groups[id],
      items: looks,
    })),
    note: (id) => templateSize(id, copy),
    copy,
  });
}
