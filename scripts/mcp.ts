import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { agentFiles, siteOrigin } from '../site/lib/agent-content.ts';
import { createAgentMcpServer } from '../site/lib/agent-mcp.ts';
import { publicAgentResources } from '../site/lib/agent-tools.ts';

if (import.meta.main) {
  const files = publicAgentResources(agentFiles(siteOrigin()));
  const server = createAgentMcpServer(async () => files);
  await server.connect(new StdioServerTransport());
}
