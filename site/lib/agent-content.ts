import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { version } from '../../package.json';
import { localizePath } from '../i18n/config.ts';
import { registerLocale, registeredLocale } from '../i18n/locale-data.ts';
import {
  localizedDocCatalog,
  localizedExamples,
  localizedTemplates,
} from '../i18n/localized-catalog.ts';
import { messages } from '../i18n/messages/index.ts';
import { componentsMarkdown, templatesMarkdown } from './agent-components.ts';
import { setLlmsFull } from './agent-full-text.ts';
import { addLocalizedResources } from './agent-localized.ts';
import { formatAgent, guide, installCommands } from './agent-markdown.ts';
import { mcpServerCard } from './agent-mcp.ts';
import { playgroundMarkdown } from './agent-playground.ts';
import { mcpResourcesPath, publicAgentResources } from './agent-tools.ts';
import {
  pageMarkdown,
  pageRoutes,
  redirectRules,
  staticHeaders,
} from './markdown-routes.ts';
import { publicExampleIds, publicExamplePath } from './public-examples.ts';
import { registryFiles } from './registry.ts';
import {
  installCommand,
  registryItems,
  registryPath,
} from './registry-catalog.ts';
import { PUBLIC_SITE_ORIGIN } from './site-origin.ts';
import { sitemap } from './site-sitemap.ts';
import { skillInstaller } from './skill-installer.ts';

// Build scripts ask for both catalogs synchronously; the browser entry loads
// Chinese with its own chunk. Tests pre-register the full locale first.
if (!registeredLocale('zh-CN'))
  registerLocale('zh-CN', {
    messages: messages['zh-CN'],
    editorMessages: undefined,
  });

const root = fileURLToPath(new URL('../../', import.meta.url));
const skillPath = '/skills/heroui-editor/SKILL.md';

export function publicSource(id: string) {
  if (!publicExampleIds.includes(id)) throw new Error('Unknown public example');
  const path = publicExamplePath(join(root, 'site/examples', id + '.tsx'));
  return readFileSync(path, 'utf8');
}

function addSamples(files: Map<string, string>, origin: string) {
  const examples = localizedExamples('en');
  const blocks = localizedTemplates('en');
  const lines = ['# Public examples'];
  for (const id of publicExampleIds) {
    const entry =
      examples.find((item) => item.id === id) ??
      blocks.find((item) => item.id === id);
    const title = entry?.title ?? id.replaceAll('-', ' ');
    const path = `/examples/${id}.md`;
    lines.push(`- [${title}](${origin}${path})`);
    files.set(
      path,
      `# ${title}\n\n${entry?.description ?? ''}\n\n\`\`\`tsx\n${publicSource(id).trimEnd()}\n\`\`\`\n`
    );
  }
  files.set('/examples.md', lines.join('\n') + '\n');
  const copy = messages.en.agentContent;
  for (const entry of blocks) {
    const path = `/blocks/${entry.id}.md`;
    const access = formatAgent(copy.freeAccess, {
      origin,
      examplesPath: `/examples/${entry.id}.md`,
      registryPath: registryPath(
        entry.id as Parameters<typeof registryPath>[0]
      ),
    });
    files.set(
      path,
      `# ${entry.title}\n\n${entry.description}\n\n${access}\n\n[${copy.tryDemo}](${origin}/blocks/${entry.id})\n`
    );
  }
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

function addIndex(files: Map<string, string>, origin: string) {
  const copy = messages.en.agentContent;
  const links = [
    `# ${copy.indexTitle}`,
    '',
    `> ${copy.indexIntro}`,
    '',
    `## ${copy.installHeading}`,
    '',
    installCommands('heroui-editor @heroui/react @heroui/styles', copy),
    '',
    `## ${copy.releaseHeading}`,
    '',
    formatAgent(copy.releaseBody, {
      version,
      changelog: `${origin}/docs/changelog.md`,
    }),
    '',
    `## ${copy.resourcesHeading}`,
    '',
    `- [${copy.resourceHome}](${origin}/)`,
    `- [${copy.resourceSkill}](${origin}${skillPath})`,
    `- [${copy.resourceFull}](${origin}/llms-full.txt)`,
    `- [${copy.resourceRegistry}](${origin}/r/registry.json)`,
    `- [${copy.resourceExamples}](${origin}/examples.md)`,
    `- [${copy.resourcePlayground}](${origin}/playground.md)`,
    `- [${copy.resourceThemes}](${origin}/themes)`,
    `- [${messages.en.header.nav.components}](${origin}/components.md)`,
    `- [${messages.en.header.nav.templates}](${origin}/templates.md)`,
    `- [${copy.resourcePricing}](${origin}/pricing.md)`,
    '',
    `## ${copy.guidesHeading}`,
    '',
    ...localizedDocCatalog('en').map(
      (page) =>
        `- [${page.title}](${origin}/docs/${page.slug}.md): ${page.description}`
    ),
    '',
    `## ${copy.zhHeading}`,
    '',
    `- [${messages['zh-CN'].agentContent.indexTitle}](${origin}/zh-CN/index.md)`,
    '',
    ...localizedDocCatalog('zh-CN').map(
      (page) =>
        `- [${page.title}](${origin}/zh-CN/docs/${page.slug}.md): ${page.description}`
    ),
  ];
  files.set('/llms.txt', links.join('\n') + '\n');
  files.set('/index.md', files.get('/llms.txt') ?? '');
  files.set('/_redirects', redirectRules());
  files.set('/sitemap.xml', sitemap(origin));
  files.set(
    '/robots.txt',
    `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`
  );
  files.set('/_headers', staticHeaders(files.keys()));
}

/** Purely public inputs. Never scan a checkout, user documents or paid archives. */
export function agentFiles(origin: string) {
  const files = new Map<string, string>();
  for (const page of localizedDocCatalog('en'))
    files.set(`/docs/${page.slug}.md`, guide(page, origin, 'en'));
  files.set('/playground.md', playgroundMarkdown('en', origin));
  files.set('/components.md', componentsMarkdown('en', origin));
  files.set('/templates.md', templatesMarkdown('en', origin));
  addLocalizedResources(files, origin, 'zh-CN');
  files.set(
    '/pricing.md',
    `# ${messages.en.agentContent.pricingTitle}\n\n${formatAgent(
      messages.en.agentContent.pricingBody,
      {
        origin,
        guidePath: localizePath('en', '/docs/source-registry.md'),
      }
    )}\n`
  );
  addSamples(files, origin);
  for (const [path, json] of registryFiles(origin)) files.set(path, json);
  addSkill(files);
  files.set(
    '/.well-known/mcp/server-card.json',
    JSON.stringify(mcpServerCard(origin), null, 2) + '\n'
  );
  files.set('/install', skillInstaller(origin));
  setLlmsFull(
    files,
    origin,
    messages.en.agentContent.indexTitle,
    messages.en.agentContent.indexIntro
  );
  addIndex(files, origin);
  files.set(
    mcpResourcesPath,
    JSON.stringify([...publicAgentResources(files)]) + '\n'
  );
  return files;
}

export function siteOrigin() {
  try {
    const config = JSON.parse(
      readFileSync(join(root, 'wrangler.jsonc'), 'utf8')
    ) as { routes?: { pattern?: string }[] };
    const pattern = config.routes?.[0]?.pattern;
    if (pattern) return new URL('https://' + pattern).origin;
  } catch {
    // Public exports intentionally omit production wrangler.jsonc.
  }
  return PUBLIC_SITE_ORIGIN;
}
