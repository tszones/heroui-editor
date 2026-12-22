import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  ownExtensions,
  registryCli,
  registryPath,
} from '../site/lib/registry-catalog.ts';
import { runBun } from './run-bun.ts';

const titled = (type: string, title: string, text: string) => ({
  type,
  version: 1,
  children: [
    {
      type: 'heading',
      tag: 'h3',
      version: 1,
      children: [{ type: 'text', version: 1, text: title }],
    },
    {
      type: 'paragraph',
      version: 1,
      children: [{ type: 'text', version: 1, text }],
    },
  ],
});

const names = ownExtensions.map(({ name }) => name).join(', ');

/** A document with each block, the way the editor saves it. */
const saved = {
  root: {
    type: 'root',
    version: 1,
    children: [
      { type: 'ticket', version: 1, id: 'TICKET-101' },
      {
        type: 'product-card',
        version: 1,
        id: 7,
        title: 'Desk lamp',
        price: 20,
        image: '',
      },
      {
        type: 'quick-poll',
        version: 1,
        options: ['Yes', 'No'],
        isMultiple: false,
        children: [
          {
            type: 'paragraph',
            version: 1,
            children: [{ type: 'text', version: 1, text: 'Coming?' }],
          },
        ],
      },
      {
        type: 'link-buttons',
        version: 1,
        children: [
          {
            type: 'link-button',
            version: 1,
            href: '/start',
            children: [{ type: 'text', version: 1, text: 'Begin' }],
          },
          {
            type: 'link-button',
            version: 1,
            href: '/more',
            look: 'text',
            children: [{ type: 'text', version: 1, text: 'Read on' }],
          },
        ],
      },
      { type: 'steps', version: 1, children: [titled('step', 'Dig', 'Deep')] },
      {
        type: 'timeline',
        version: 1,
        children: [{ ...titled('moment', 'Open', 'Doors'), date: 'March' }],
      },
      {
        type: 'faq',
        version: 1,
        children: [titled('question', 'Why?', 'Because')],
      },
    ],
  },
};

/** Installs every block, one file each, and registers them once. */
export async function addBlocks(host: string, origin: string) {
  const urls = ownExtensions.map(({ id }) => origin + registryPath(id));
  await runBun(host, 'x', '--bun', registryCli, 'add', ...urls, '--yes');
  for (const { id } of ownExtensions) {
    const file = join(host, 'src/widgets/editor', id + '.tsx');
    const sources = [
      ...readFileSync(file, 'utf8').matchAll(/from ['"]([^'"]+)['"]/g),
    ].map(([, source]) => source);
    // Nothing internal, and nothing from Lexical.
    const allowed = [
      '@heroui/react',
      'heroui-editor/extend',
      'lucide-react',
      'react',
    ];
    for (const source of sources) assert.ok(allowed.includes(source), source);
  }
  const imports = ownExtensions
    .map(({ id, name }) => `import { ${name} } from './widgets/editor/${id}';`)
    .join('\n');
  writeFileSync(
    join(host, 'src/own-blocks.tsx'),
    `import { Editor } from 'heroui-editor';
import { DocumentReader } from 'heroui-editor/reader';
${imports}
export const extensions = [${names}];
export const saved = ${JSON.stringify(saved)};
export function OwnBlocks() {
  return (
    <>
      <Editor aria-label="Own blocks" extensions={extensions} initialState={JSON.stringify(saved)} />
      <DocumentReader document={JSON.stringify(saved)} extensions={extensions} />
    </>
  );
}
`
  );
  writeFileSync(
    join(host, 'src/read-blocks.tsx'),
    `import { renderDocumentHtml } from 'heroui-editor/reader';
import { extensions, saved } from './own-blocks';
const html = renderDocumentHtml(JSON.stringify(saved), { extensions });
for (const text of ['TICKET-101', 'Desk lamp', 'Coming?', '<li>No</li>', 'href="/start"', 'Read on</div><svg', 'Dig', 'March', '<details'])
  if (!html.includes(text)) throw new Error('Missing ' + text + ' in ' + html);
`
  );
}
