export const mcpResourcesPath = '/.well-known/mcp/resources.json';

/** Select only resources already generated for anonymous public readers. */
export function publicAgentResources(files: Map<string, string>) {
  return new Map(
    [...files].filter(([path]) =>
      /^(?:\/zh-CN)?\/(?:docs\/[\w-]+\.md|examples\/[\w-]+\.md|blocks\/[\w-]+\.md|r\/[\w-]+\.json)$/.test(
        path
      )
    )
  );
}

function title(path: string, content: string) {
  return content.match(/^# (.+)$/m)?.[1] ?? path.split('/').at(-1) ?? path;
}

export function searchAgentFiles(
  files: Map<string, string>,
  query: string,
  limit = 10
) {
  const terms = query.trim().toLowerCase().split(/\s+/);
  if (!query.trim() || query.length > 200)
    throw new Error('Use a query of 1–200 characters');
  return [...publicAgentResources(files)]
    .flatMap(([path, content]) => {
      const text = content.toLowerCase();
      const heading = title(path, content);
      if (!terms.every((term) => (path + '\n' + text).includes(term)))
        return [];
      const position = Math.max(0, text.indexOf(terms[0]) - 60);
      const score = terms.filter((term) =>
        (path + ' ' + heading.toLowerCase()).includes(term)
      ).length;
      return [
        {
          path,
          title: heading,
          snippet: content.slice(position, position + 320),
          score,
        },
      ];
    })
    .sort((a, b) => b.score - a.score || a.path.localeCompare(b.path))
    .slice(0, limit)
    .map(({ score: _score, ...result }) => result);
}

function listResources(
  files: Map<string, string>,
  kind: 'guides' | 'examples',
  locale: string
) {
  const prefix = locale === 'zh-CN' ? '/zh-CN' : '';
  const pattern = new RegExp(
    `^${prefix}/${kind === 'guides' ? 'docs' : 'examples'}/([\\w-]+)\\.md$`
  );
  const entries = [...files].flatMap(([path, content]) => {
    const id = path.match(pattern)?.[1];
    return id
      ? [{ id, title: title(path, content), path, access: 'public' }]
      : [];
  });
  if (kind === 'examples') {
    for (const [path, content] of files) {
      const id = path.match(
        new RegExp(`^${prefix}/blocks/([\\w-]+)\\.md$`)
      )?.[1];
      if (id && !files.has(`${prefix}/examples/${id}.md`))
        entries.push({
          id,
          title: title(path, content),
          path,
          access: 'preview',
        });
    }
  }
  return entries;
}

export function callAgentTool(
  files: Map<string, string>,
  name: string,
  args: Record<string, unknown>
) {
  const locale = args.locale ?? 'en';
  if (locale !== 'en' && locale !== 'zh-CN') throw new Error('Unknown locale');
  const prefix = locale === 'zh-CN' ? '/zh-CN' : '';
  if (name === 'search') {
    if (typeof args.query !== 'string') throw new Error('query is required');
    const limit = args.limit ?? 10;
    if (
      typeof limit !== 'number' ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 20
    )
      throw new Error('limit must be an integer from 1 to 20');
    return JSON.stringify(searchAgentFiles(files, args.query, limit), null, 2);
  }
  if (name === 'list_guides' || name === 'list_examples')
    return JSON.stringify(
      listResources(
        files,
        name === 'list_guides' ? 'guides' : 'examples',
        locale
      ),
      null,
      2
    );
  const id = args.id;
  if (id !== undefined && (typeof id !== 'string' || !/^[\w-]+$/.test(id)))
    throw new Error('Invalid public resource id');
  let path: string | undefined;
  if (name === 'get_guide' && id) path = `${prefix}/docs/${id}.md`;
  if (name === 'get_example' && id) {
    path = `${prefix}/examples/${id}.md`;
    if (!files.has(path)) path = `${prefix}/blocks/${id}.md`;
  }
  if (name === 'get_registry') path = `/r/${id ?? 'registry'}.json`;
  const content = path ? files.get(path) : undefined;
  if (content === undefined) throw new Error('Unknown public resource');
  return content;
}
