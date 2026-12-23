import type { Messages } from '../i18n/messages/index.ts';
import type { BuilderBlockId } from './builder-blocks.ts';

export type PlaygroundDocument = Messages['playgroundDocument'];

const code = [
  "const absent = ['Ada'];",
  "const reviewers = ['Mina', 'Leo', 'Ada'].filter((name) => !absent.includes(name)).map((name) => ({ name, approved: false }));",
];

export const codeMarkdown = ['```tsx', ...code, '```'].join('\n');

export function tableMarkdown({ table: [head, ...rows] }: PlaygroundDocument) {
  const row = (cells: string[]) => `| ${cells.join(' | ')} |`;
  return [row(head), row(head.map(() => '---')), ...rows.map(row)].join('\n');
}

export const tasks = (document: PlaygroundDocument) =>
  document.checks
    .map((check, index) => `- [${index === 0 ? 'x' : ' '}] ${check}`)
    .join('\n');

/** The sample as Markdown, with nothing in it that `blocks` cannot show. */
export function sampleMarkdown(
  document: PlaygroundDocument,
  blocks: readonly BuilderBlockId[],
  /** Where the picture is, for a project outside this site. */
  origin = ''
) {
  const samples: Partial<Record<BuilderBlockId, string>> = {
    checkLists: tasks(document),
    lists: document.table
      .slice(1)
      .map(([task]) => `- ${task}`)
      .join('\n'),
    quotes: `> ${document.quote}`,
    tables: tableMarkdown(document),
    codeBlocks: codeMarkdown,
    images: `![${document.picture}](${origin}/samples/hills.webp)`,
    dividers: '---',
    links: document.link,
  };
  return [
    blocks.includes('headings') ? `## ${document.heading}` : document.heading,
    document.start,
    ...blocks.flatMap((id) => samples[id] ?? []),
  ].join('\n\n');
}
