function resourceLocale(path: string) {
  return path === '/zh-CN' || path.startsWith('/zh-CN/') ? 'zh-CN' : 'en';
}

function resourceType(path: string) {
  const local = path.replace(/^\/zh-CN(?=\/)/, '');
  if (/^\/docs\/[^/]+\.md$/.test(local)) return 'guide';
  if (local === '/examples.md') return 'example-index';
  if (/^\/examples\/[^/]+\.md$/.test(local)) return 'example';
  if (/^\/blocks\/[^/]+\.md$/.test(local)) return 'template';
  if (local === '/playground.md') return 'playground';
  if (local === '/components.md') return 'component-index';
  if (local === '/templates.md') return 'template-index';
  if (local === '/pricing.md') return 'pricing';
  if (local === '/index.md') return 'index';
  if (local.endsWith('/SKILL.md')) return 'skill';
  if (/^\/r\/[^/]+\.json$/.test(local)) return 'registry';
  if (
    local.startsWith('/.well-known/agent-skills/') ||
    local.startsWith('/.well-known/skills/')
  )
    return 'skill-discovery';
  if (local.startsWith('/.well-known/mcp/')) return 'mcp';
  if (local === '/install') return 'installer';
  throw new Error('Unknown agent resource ' + path);
}

/** Prefix one llms-full.txt resource without changing its body. JSON stays inside a fence. */
function fullResource(origin: string, path: string, body: string) {
  const content = path.endsWith('.json')
    ? '```json\n' + body + (body.endsWith('\n') ? '```\n' : '\n```\n')
    : body;
  return (
    `URL: ${origin}${path}\n` +
    `Locale: ${resourceLocale(path)}\n` +
    `Type: ${resourceType(path)}\n\n` +
    content
  );
}

export function setLlmsFull(
  files: Map<string, string>,
  origin: string,
  title: string,
  intro: string
) {
  files.set(
    '/llms-full.txt',
    `# ${title}\n\n${intro}\n\n` +
      [...files.entries()]
        .map(([path, body]) => fullResource(origin, path, body))
        .join('\n---\n\n')
  );
}
