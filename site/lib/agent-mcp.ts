import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  type Tool,
} from '@modelcontextprotocol/sdk/types.js';
import manifest from '../../package.json';
import { callAgentTool } from './agent-tools.ts';

const serverInfo = { name: 'heroui-editor', version: manifest.version };

const locale = { type: 'string', enum: ['en', 'zh-CN'], default: 'en' };
const id = { type: 'string', pattern: '^[\\w-]+$' };
const annotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

function tool(
  name: string,
  description: string,
  properties: Record<string, object>,
  required: string[] = []
): Tool {
  return {
    name,
    description,
    annotations,
    inputSchema: {
      type: 'object',
      properties,
      required,
      additionalProperties: false,
    },
  };
}

export const agentToolDefinitions = [
  tool(
    'search',
    'Search public guides, examples and registry source.',
    {
      query: { type: 'string', minLength: 1, maxLength: 200 },
      limit: { type: 'integer', minimum: 1, maximum: 20, default: 10 },
    },
    ['query']
  ),
  tool('list_guides', 'List the published guides.', { locale }),
  tool('get_guide', 'Read a published guide as Markdown.', { id, locale }, [
    'id',
  ]),
  tool(
    'list_examples',
    'List public TSX examples and Pro preview descriptions.',
    { locale }
  ),
  tool(
    'get_example',
    'Read complete public TSX, or only the published Pro preview description.',
    { id, locale },
    ['id']
  ),
  tool(
    'get_registry',
    'Read the public registry index or an item with its editable source.',
    { id }
  ),
];

export function mcpServerCard(origin: string) {
  return {
    serverInfo,
    description:
      'Read-only public HeroUI Editor documentation, examples and registry.',
    transport: { type: 'streamable-http', url: origin + '/mcp' },
    authentication: { required: false },
    capabilities: { tools: {} },
    tools: agentToolDefinitions,
  };
}

export function createAgentMcpServer(load: () => Promise<Map<string, string>>) {
  const server = new Server(serverInfo, { capabilities: { tools: {} } });
  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: agentToolDefinitions,
  }));
  server.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
    try {
      const definition = agentToolDefinitions.find(
        ({ name }) => name === params.name
      );
      if (!definition) throw new Error('Unknown public tool');
      const args = params.arguments ?? {};
      const allowed = definition.inputSchema.properties ?? {};
      if (Object.keys(args).some((key) => !(key in allowed)))
        throw new Error('Unknown tool argument');
      const text = callAgentTool(await load(), params.name, args);
      return { content: [{ type: 'text', text }] };
    } catch {
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text: 'Unable to read public resource. Check the tool name, arguments and listed resource IDs.',
          },
        ],
      };
    }
  });
  return server;
}
