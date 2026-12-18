import {
  agentFiles,
  publicSource,
  siteOrigin,
} from '../site/lib/agent-content.ts';
import { agentPrompts } from '../site/lib/agent-prompts.ts';
import { searchAgentFiles } from '../site/lib/agent-tools.ts';
import { blockCatalog } from '../site/lib/block-catalog.ts';
import { docCatalog } from '../site/lib/doc-catalog.ts';
import { publicExampleIds } from '../site/lib/public-examples.ts';
import { registryFiles } from '../site/lib/registry.ts';
import { registryItems, registryPath } from '../site/lib/registry-catalog.ts';

const help =
  'bun scripts/agent.ts list [--json] | search <query> | docs <slug> | example <id> | registry <id> | prompt <id> | skill';

export function agentCommand(args: string[]) {
  const [command, id] = args;
  if (args.length > 2) return;
  if (!command || command === '--help') return help;
  if (command === 'list' && (!id || id === '--json')) {
    const index = {
      docs: docCatalog.map((page) => page.slug),
      examples: publicExampleIds,
      registry: registryItems.map((item) => item.name),
      prompts: agentPrompts.map((prompt) => prompt.id),
      blocks: blockCatalog.map(({ id, access }) => ({ id, access })),
    };
    return JSON.stringify(index, null, id ? undefined : 2);
  }
  if (command === 'search' && id?.trim() && id.length <= 200)
    return JSON.stringify(
      searchAgentFiles(agentFiles(siteOrigin()), id),
      null,
      2
    );
  if (command === 'registry') {
    const item = registryItems.find((entry) => entry.name === id);
    if (item) return registryFiles(siteOrigin()).get(registryPath(item.name));
  }
  if (command === 'example' && publicExampleIds.includes(id))
    return publicSource(id);
  if (command === 'prompt')
    return agentPrompts.find((item) => item.id === id)?.text;
  if (command === 'skill' && !id)
    return agentFiles(siteOrigin()).get('/skills/heroui-editor/SKILL.md');
  if (command === 'docs' && docCatalog.some((page) => page.slug === id)) {
    return agentFiles(siteOrigin()).get('/docs/' + id + '.md');
  }
}

if (import.meta.main) {
  const result = agentCommand(process.argv.slice(2));
  if (result === undefined) {
    console.error('Unknown public resource or arguments. ' + help);
    process.exitCode = 1;
  } else {
    process.stdout.write(result.endsWith('\n') ? result : result + '\n');
  }
}
