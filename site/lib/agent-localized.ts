import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { version } from '../../package.json';
import type { Locale } from '../i18n/config.ts';
import { localizePath } from '../i18n/config.ts';
import {
  localizedDocCatalog,
  localizedExamples,
  localizedTemplates,
} from '../i18n/localized-catalog.ts';
import { messages } from '../i18n/messages/index.ts';
import { componentsMarkdown, templatesMarkdown } from './agent-components.ts';
import { formatAgent, guide, installCommands } from './agent-markdown.ts';
import { playgroundMarkdown } from './agent-playground.ts';
import { localizedExample } from './example-text.ts';
import { publicExampleIds, publicExamplePath } from './public-examples.ts';
import { registryPath } from './registry-catalog.ts';

const root = fileURLToPath(new URL('../../', import.meta.url));

function sourceFor(id: string, locale: Locale) {
  const source = readFileSync(
    publicExamplePath(join(root, 'site/examples', id + '.tsx')),
    'utf8'
  );
  return localizedExample(id, source, locale);
}

function addGuides(files: Map<string, string>, origin: string, locale: Locale) {
  for (const page of localizedDocCatalog(locale))
    files.set(
      localizePath(locale, `/docs/${page.slug}.md`),
      guide(page, origin, locale)
    );
  files.set(
    localizePath(locale, '/playground.md'),
    playgroundMarkdown(locale, origin)
  );
  files.set(
    localizePath(locale, '/components.md'),
    componentsMarkdown(locale, origin)
  );
  files.set(
    localizePath(locale, '/templates.md'),
    templatesMarkdown(locale, origin)
  );
}

function addPricing(
  files: Map<string, string>,
  origin: string,
  locale: Locale
) {
  const copy = messages[locale].agentContent;
  const guidePath = localizePath(locale, '/docs/source-registry.md');
  files.set(
    localizePath(locale, '/pricing.md'),
    `# ${copy.pricingTitle}\n\n${formatAgent(copy.pricingBody, {
      origin,
      guidePath,
    })}\n`
  );
}

function addExamples(
  files: Map<string, string>,
  origin: string,
  locale: Locale
) {
  const copy = messages[locale].agentContent;
  const examples = localizedExamples(locale);
  const blocks = localizedTemplates(locale);
  const lines = [`# ${copy.examplesTitle}`];
  for (const id of publicExampleIds) {
    const entry =
      examples.find((item) => item.id === id) ??
      blocks.find((item) => item.id === id);
    const title = entry?.title ?? id.replaceAll('-', ' ');
    const path = localizePath(locale, `/examples/${id}.md`);
    lines.push(`- [${title}](${origin}${path})`);
    files.set(
      path,
      `# ${title}\n\n${entry?.description ?? ''}\n\n\`\`\`tsx\n${sourceFor(id, locale).trimEnd()}\n\`\`\`\n`
    );
  }
  files.set(localizePath(locale, '/examples.md'), lines.join('\n') + '\n');
}

function addBlocks(files: Map<string, string>, origin: string, locale: Locale) {
  const copy = messages[locale].agentContent;
  for (const entry of localizedTemplates(locale)) {
    const path = localizePath(locale, `/blocks/${entry.id}.md`);
    const access = formatAgent(copy.freeAccess, {
      origin,
      examplesPath: localizePath(locale, `/examples/${entry.id}.md`),
      registryPath: registryPath(
        entry.id as Parameters<typeof registryPath>[0]
      ),
    });
    const demoPath = localizePath(locale, `/blocks/${entry.id}`);
    files.set(
      path,
      `# ${entry.title}\n\n${entry.description}\n\n${access}\n\n[${copy.tryDemo}](${origin}${demoPath})\n`
    );
  }
}

function addIndex(files: Map<string, string>, origin: string, locale: Locale) {
  const copy = messages[locale].agentContent;
  const link = (path: string) => `${origin}${localizePath(locale, path)}`;
  const index = [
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
      changelog: link('/docs/changelog.md'),
    }),
    '',
    `## ${copy.resourcesHeading}`,
    '',
    `- [${copy.resourceHome}](${link('/')})`,
    `- [${copy.resourceSkill}](${origin}/skills/heroui-editor/SKILL.md)`,
    `- [${copy.resourceFull}](${origin}/llms-full.txt)`,
    `- [${copy.resourceRegistry}](${origin}/r/registry.json)`,
    `- [${copy.resourceExamples}](${link('/examples.md')})`,
    `- [${copy.resourcePlayground}](${link('/playground.md')})`,
    `- [${copy.resourceThemes}](${link('/themes')})`,
    `- [${messages[locale].header.nav.components}](${link('/components.md')})`,
    `- [${messages[locale].header.nav.templates}](${link('/templates.md')})`,
    `- [${copy.resourcePricing}](${link('/pricing.md')})`,
    '',
    `## ${copy.guidesHeading}`,
    '',
    ...localizedDocCatalog(locale).map(
      (page) =>
        `- [${page.title}](${link(`/docs/${page.slug}.md`)}): ${page.description}`
    ),
  ];
  files.set(localizePath(locale, '/index.md'), index.join('\n') + '\n');
}

export function addLocalizedResources(
  files: Map<string, string>,
  origin: string,
  locale: Locale
) {
  addGuides(files, origin, locale);
  addPricing(files, origin, locale);
  addExamples(files, origin, locale);
  addBlocks(files, origin, locale);
  addIndex(files, origin, locale);
}
