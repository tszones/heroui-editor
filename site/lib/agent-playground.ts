import type { Locale } from '../i18n/config.ts';
import { messages } from '../i18n/messages/index.ts';

/** Markdown mirror of the Playground page for agents and static routes. */
export function playgroundMarkdown(locale: Locale, origin: string): string {
  const copy = messages[locale];
  const playground = copy.playground;
  const status = playground.matrixStatus;
  const lines = [
    `# ${playground.title}`,
    '',
    playground.description,
    '',
    copy.agentContent.playgroundUsage,
    '',
    `## ${playground.matrixTitle}`,
    '',
    playground.matrixIntro,
    '',
    `| ${playground.matrixColumns.capability} | ${playground.matrixColumns.status} | ${playground.matrixColumns.detail} |`,
    '| --- | --- | --- |',
    ...playground.matrix.map(
      (row) =>
        `| ${row.capability} | ${status[row.status as keyof typeof status]} | ${row.detail} |`
    ),
    '',
    `## ${playground.exportTitle}`,
    '',
    playground.npmNotice,
    '',
    `[${copy.agentContent.resourcePricing}](${origin}${locale === 'en' ? '' : '/' + locale}/pricing.md)`,
    '',
  ];
  return lines.join('\n');
}
