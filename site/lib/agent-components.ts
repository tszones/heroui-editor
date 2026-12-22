import { type Locale, localizePath } from '../i18n/config.ts';
import { messages } from '../i18n/messages/index.ts';
import { styleGroups } from './component-styles.ts';
import { installCommand, registryPath } from './registry-catalog.ts';

/** Every copyable style with its source and install command. */
export function componentsMarkdown(locale: Locale, origin: string) {
  const { componentStyles: copy, header } = messages[locale];
  const lines = [
    `# ${header.nav.components}`,
    '',
    copy.metaDescription,
    '',
    `[${header.nav.components}](${origin}${localizePath(locale, '/components')})`,
  ];
  for (const { id, styles } of styleGroups) {
    lines.push('', `## ${copy.groups[id]}`);
    for (const style of styles)
      lines.push(
        '',
        `### ${copy.names[style]}`,
        '',
        copy.descriptions[style],
        '',
        `[${copy.code}](${origin}${registryPath(style)})`,
        '',
        '```bash',
        installCommand(style, origin),
        '```'
      );
  }
  return lines.join('\n') + '\n';
}
