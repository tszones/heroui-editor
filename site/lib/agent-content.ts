import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { agentPrompts } from './agent-prompts.ts';
import { blockCatalog, proPrice } from './block-catalog.ts';
import { docCatalog } from './doc-catalog.ts';
import { exampleCatalog } from './example-catalog.ts';
import { browserRoutes, pageRoutes, staticHeaders } from './markdown-routes.ts';
import { publicExampleIds, publicExamplePath } from './public-examples.ts';
import { registryFiles } from './registry.ts';
import {
  installCommand,
  registryItems,
  registryPath,
} from './registry-catalog.ts';

const root = fileURLToPath(new URL('../../', import.meta.url));
const skillPath = '/skills/heroui-editor/SKILL.md';
const intro =
  'HeroUI Editor is a React 19 block editor for HeroUI v3, Tailwind v4 and Lexical 0.54. The MIT-licensed core is published on npm as heroui-editor, with its source included.';

export function publicSource(id: string) {
  if (!publicExampleIds.includes(id)) throw new Error('Unknown public example');
  const path = publicExamplePath(join(root, 'site/examples', id + '.tsx'));
  return readFileSync(path, 'utf8');
}

function markdownLine(line: string, origin: string) {
  const example = line.match(/^<Preview example="([\w-]+)" \/>$/)?.[1];
  if (example) {
    if (!publicExampleIds.includes(example))
      throw new Error('Unknown example ' + example);
    return `[Example source: ${example}](${origin}/examples/${example}.md)`;
  }
  if (line === '<RegistryDemo />') {
    return registryItems
      .map(({ name, title }) =>
        [
          '[' + title + '](' + origin + registryPath(name) + ')',
          '',
          '```bash',
          installCommand(name, origin),
          '```',
        ].join('\n')
      )
      .join('\n\n');
  }
  if (line === '<AgentPrompts />') {
    return agentPrompts
      .map(({ title, text }) => `### ${title}\n\n${text}`)
      .join('\n\n');
  }
  if (line === '<DocumentExample />')
    return `[Save and restore example](${origin}/examples/content-state.md)`;
  if (line === '<BlockGallery />')
    return `[Block gallery in the browser](${origin}/docs/blocks#block-examples)`;
  const install = line.match(/^<PmTabs packageName="([\w.:/-]+)" \/>$/)?.[1];
  if (install) return ['```bash', 'bun add ' + install, '```'].join('\n');
  if (line === '</Callout>') return '';
  if (line.startsWith('<Callout'))
    return line.includes('warning') ? '**Warning**' : '**Note**';
  if (/^\s*<\/?[A-Z]/.test(line))
    throw new Error('Missing Markdown rendering for ' + line);
  return line.replace(/\]\(\/(?!\/)([^)#\s]+)(#[^)]+)?\)/g, (_, path, hash) => {
    const suffix = /^(docs\/[^/]+|pricing|blocks|examples)$/.test(path)
      ? '.md'
      : '';
    return `](${origin}/${path}${suffix}${hash ?? ''})`;
  });
}

function guide(entry: (typeof docCatalog)[number], origin: string) {
  const input = readFileSync(
    join(root, 'site/docs', entry.slug + '.mdx'),
    'utf8'
  );
  let fenced = false;
  const lines = input.split('\n').map((line) => {
    if (line.startsWith('```')) fenced = !fenced;
    return fenced ? line : markdownLine(line, origin);
  });
  if (fenced) throw new Error('Unclosed example in ' + entry.slug);
  return `# ${entry.title}\n\n${entry.description}\n\n${lines.join('\n').trim()}\n`;
}

function addSkill(files: Map<string, string>) {
  const skill = readFileSync(join(root, skillPath), 'utf8');
  const header = skill.split('\n---\n')[0];
  const description = header.match(/^description: (.+)$/m)?.[1];
  if (!header.startsWith('---\nname: heroui-editor\n') || !description)
    throw new Error('Invalid skill metadata');
  const digest = 'sha256:' + createHash('sha256').update(skill).digest('hex');
  const discovery =
    JSON.stringify(
      {
        $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json',
        skills: [
          {
            name: 'heroui-editor',
            type: 'skill-md',
            description,
            url: skillPath,
            digest,
          },
        ],
      },
      null,
      2
    ) + '\n';
  files.set(skillPath, skill);
  files.set('/.well-known/agent-skills/index.json', discovery);
  files.set('/.well-known/skills/index.json', discovery);
}

function addSamples(files: Map<string, string>, origin: string) {
  const examples = ['# Public examples'];
  for (const id of publicExampleIds) {
    const entry =
      exampleCatalog.find((item) => item.id === id) ??
      blockCatalog.find((item) => item.id === id);
    const title = entry?.title ?? id.replaceAll('-', ' ');
    const path = `/examples/${id}.md`;
    examples.push(`- [${title}](${origin}${path})`);
    files.set(
      path,
      `# ${title}\n\n${entry?.description ?? ''}\n\n\`\`\`tsx\n${publicSource(id).trimEnd()}\n\`\`\`\n`
    );
  }
  files.set('/examples.md', examples.join('\n') + '\n');
  const blocks = ['# Editor layouts'];
  for (const entry of blockCatalog) {
    const path = `/blocks/${entry.id}.md`;
    const access =
      entry.access === 'free'
        ? `[Free TSX source](${origin}/examples/${entry.id}.md) · [Install from the registry](${origin}${registryPath(entry.id)})`
        : `Public demo only. Planned for Blocks Pro: ${entry.planned}`;
    blocks.push(`- [${entry.title}](${origin}${path}) — ${entry.access}`);
    files.set(
      path,
      `# ${entry.title}\n\n${entry.description}\n\n${access}\n\n[Try the demo](${origin}/blocks/${entry.id})\n`
    );
  }
  files.set('/blocks.md', blocks.join('\n') + '\n');
}

function addIndex(files: Map<string, string>, origin: string) {
  const links = [
    '# HeroUI Editor',
    '',
    `> ${intro}`,
    '',
    '## Resources',
    '',
    `- [Homepage](${origin}/)`,
    `- [Agent skill](${origin}${skillPath})`,
    `- [Full documentation](${origin}/llms-full.txt)`,
    `- [Source registry](${origin}/r/registry.json)`,
    `- [Free source examples](${origin}/examples.md)`,
    `- [Editor layouts](${origin}/blocks.md)`,
    `- [Pricing and availability](${origin}/pricing.md)`,
    '',
    '## Guides',
    '',
    ...docCatalog.map(
      (page) =>
        `- [${page.title}](${origin}/docs/${page.slug}.md): ${page.description}`
    ),
  ];
  files.set('/llms.txt', links.join('\n') + '\n');
  files.set('/index.md', files.get('/llms.txt') ?? '');
  files.set('/_headers', staticHeaders(files.keys()));
  files.set(
    '/_redirects',
    browserRoutes
      .slice(1)
      .flatMap((route) => [route + ' / 200', route + '/ ' + route + ' 301'])
      .join('\n') + '\n'
  );
  const urls = pageRoutes
    .map((path) => `<url><loc>${origin}${path}</loc></url>`)
    .join('\n');
  files.set(
    '/sitemap.xml',
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
  );
  files.set(
    '/robots.txt',
    `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`
  );
}

/** Purely public inputs. Never scan a checkout, user documents or paid archives. */
export function agentFiles(origin: string) {
  const files = new Map<string, string>();
  for (const page of docCatalog)
    files.set(`/docs/${page.slug}.md`, guide(page, origin));
  files.set(
    '/pricing.md',
    `# Pricing\n\n${intro}\n\nThe MIT core and [editable toolbar](${origin}/docs/source-registry.md) are free. Blocks Pro costs ${proPrice} once per developer. Includes 12 months of updates. Keep purchased versions indefinitely. No automatic renewal. Previews only, sales have not opened.\n`
  );
  addSamples(files, origin);
  files.set(
    '/llms-full.txt',
    `# HeroUI Editor\n\n${intro}\n\n` + [...files.values()].join('\n---\n\n')
  );
  for (const [path, json] of registryFiles(origin)) files.set(path, json);
  addSkill(files);
  addIndex(files, origin);
  return files;
}

export function siteOrigin() {
  const config = JSON.parse(readFileSync(join(root, 'wrangler.jsonc'), 'utf8'));
  return new URL('https://' + config.routes[0].pattern).origin;
}
