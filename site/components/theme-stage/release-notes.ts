import type { Messages } from '../../i18n/messages/index.ts';

export function leadParagraph(copy: Messages['poster']) {
  const [before, link, between, marked, after] = copy.lead;
  return `${before}[${link}](https://heroui-editor.tszones.com)${between}==${marked}==${after}`;
}

/** The poster's document as Markdown, without its widest table column. */
export function releaseNotes(copy: Messages['poster']) {
  const row = (cells: readonly string[]) =>
    `| ${cells.slice(0, 4).join(' | ')} |`;
  return [
    `# ${copy.title}`,
    '',
    leadParagraph(copy),
    '',
    row(copy.columns),
    row(['---', '---', '---', '---']),
    ...copy.rows.map(row),
    '',
    ...copy.checks.map((item, index) => `- [${index ? ' ' : 'x'}] ${item}`),
    '',
    `> ${copy.quote}`,
  ].join('\n');
}
