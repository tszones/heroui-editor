import { expect, test } from 'bun:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import manifest from '../package.json';
import { agentCommand } from '../scripts/agent.ts';
import {
  agentFiles,
  publicSource,
  siteOrigin,
} from '../site/lib/agent-content.ts';
import { agentToolDefinitions } from '../site/lib/agent-mcp.ts';
import {
  callAgentTool,
  mcpResourcesPath,
  publicAgentResources,
} from '../site/lib/agent-tools.ts';

const files = agentFiles(siteOrigin());
const resources = publicAgentResources(files);

function toolText(result: Awaited<ReturnType<Client['callTool']>>) {
  const content = result.content;
  if (!Array.isArray(content)) throw new Error('Missing tool content');
  return content
    .map((item) => (item.type === 'text' ? item.text : ''))
    .join('\n');
}

async function verifyPublicTools(client: Client) {
  const listed = await client.listTools();
  expect(listed.tools.map(({ name }) => name)).toEqual(
    agentToolDefinitions.map(({ name }) => name)
  );
  expect(
    listed.tools.every(({ annotations }) => annotations?.readOnlyHint)
  ).toBe(true);
  expect(
    toolText(
      await client.callTool({ name: 'get_guide', arguments: { id: 'editor' } })
    )
  ).toBe(files.get('/docs/editor.md') ?? '');
  expect(
    toolText(
      await client.callTool({
        name: 'get_example',
        arguments: { id: 'sheet-editor' },
      })
    )
  ).toContain(publicSource('sheet-editor').trimEnd());
  const registry = toolText(
    await client.callTool({
      name: 'get_registry',
      arguments: { id: 'basic-editor' },
    })
  );
  expect(registry).toBe(files.get('/r/basic-editor.json') ?? '');
  expect(JSON.parse(registry).files[0].content).toContain('import');
  const hits = JSON.parse(
    toolText(
      await client.callTool({
        name: 'search',
        arguments: { query: 'sheet editor' },
      })
    )
  );
  expect(
    hits.some(
      (hit: { path: string }) => hit.path === '/examples/sheet-editor.md'
    )
  ).toBe(true);
}

test('stdio accepts a real SDK client without credentials', async () => {
  const client = new Client({ name: 'test', version: '1.0.0' });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [new URL('../scripts/mcp.ts', import.meta.url).pathname],
    stderr: 'pipe',
  });
  try {
    await client.connect(transport);
    await verifyPublicTools(client);
  } finally {
    await client.close();
  }
}, 15000);

test('Pro entries contain only published preview descriptions in both locales', () => {
  for (const locale of ['en', 'zh-CN']) {
    const entries = JSON.parse(
      callAgentTool(resources, 'list_examples', { locale })
    );
    for (const id of ['flashcards', 'workspace']) {
      expect(
        entries.find((entry: { id: string }) => entry.id === id)?.access
      ).toBe('preview');
      const text = callAgentTool(resources, 'get_example', { id, locale });
      expect(text).toBe(
        files.get(`${locale === 'en' ? '' : '/zh-CN'}/blocks/${id}.md`) ?? ''
      );
      expect(text).not.toContain('```tsx');
      expect(text).not.toMatch(
        /FlashcardPreview|WorkspacePreview|export function|\.zip/
      );
    }
  }
});

test('search shares its public corpus with CLI and rejects invalid input', () => {
  expect(JSON.parse(agentCommand(['search', 'sheet editor']) ?? '')).toEqual(
    JSON.parse(callAgentTool(resources, 'search', { query: 'sheet editor' }))
  );
  expect(agentCommand(['search', ''])).toBeUndefined();
  expect(() =>
    callAgentTool(resources, 'search', { query: 'editor', limit: 0 })
  ).toThrow();
  expect(() =>
    callAgentTool(resources, 'get_example', { id: '../flashcards' })
  ).toThrow();
  expect(() =>
    callAgentTool(resources, 'get_guide', { id: 'editor', locale: 'xx' })
  ).toThrow();
});

test('server card and Worker snapshot describe only the existing public corpus', () => {
  const card = JSON.parse(files.get('/.well-known/mcp/server-card.json') ?? '');
  expect(card.transport).toEqual({
    type: 'streamable-http',
    url: siteOrigin() + '/mcp',
  });
  expect(card.authentication.required).toBe(false);
  expect(card.serverInfo).toEqual({
    name: 'heroui-editor',
    version: manifest.version,
  });
  expect(manifest.version).toBe('0.1.2');
  expect(card.tools).toEqual(agentToolDefinitions);
  expect(new Map(JSON.parse(files.get(mcpResourcesPath) ?? ''))).toEqual(
    resources
  );
  expect([...resources.keys()].every((path) => files.has(path))).toBe(true);
});
