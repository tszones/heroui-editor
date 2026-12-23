import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Locale } from '../i18n/config.ts';
import { localizePath } from '../i18n/config.ts';
import {
  localizedAgentPrompts,
  localizedRegistryItems,
} from '../i18n/localized-catalog.ts';
import { messages } from '../i18n/messages/index.ts';
import { apiPageIn, apiReference } from './api-reference.ts';
import { changelogText } from './changelog-page.ts';
import { isStyleId } from './component-styles.ts';
import { docFile } from './doc-file.ts';
import { isOwnPackage, pnpmAdd } from './pnpm-command.ts';
import { withManualText } from './pro-manual.ts';
import { publicExampleIds } from './public-examples.ts';
import { fileName, recipeFence, recipePath } from './recipe-files.ts';

const root = fileURLToPath(new URL('../../', import.meta.url));

/** An assistant runs what it reads here, so pnpm gets its own command. */
export function installCommands(
  packages: string,
  copy: { installPnpm: string }
) {
  const shell = (command: string) => '```bash\n' + command + '\n```';
  const usual = shell('bun add ' + packages);
  if (!isOwnPackage(packages)) return usual;
  return [usual, copy.installPnpm, shell(pnpmAdd(packages))].join('\n\n');
}

export function formatAgent(
  template: string,
  values: Record<string, string>
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? values[key] : match
  );
}

function localizeLink(path: string, locale: Locale) {
  const localizable =
    /^(?:docs\/|blocks\/|blocks$|pricing$|examples$|playground$|word-to-markdown$)/.test(
      path
    );
  return localizable ? localizePath(locale, '/' + path) : '/' + path;
}

/** Links of the page, pointing at the Markdown version where there is one. */
function absoluteLinks(line: string, origin: string, locale: Locale) {
  return line.replace(
    /\]\(\/(?!\/)([^)#\s]+)(#[^)]+)?\)/g,
    (_, path: string, hash: string | undefined) => {
      const queryAt = path.indexOf('?');
      const base = queryAt === -1 ? path : path.slice(0, queryAt);
      const query = queryAt === -1 ? '' : path.slice(queryAt);
      const suffix =
        !query &&
        /^(docs\/[^/]+|pricing|blocks|examples|playground)$/.test(base)
          ? '.md'
          : '';
      return `](${origin}${localizeLink(base, locale)}${suffix}${query}${hash ?? ''})`;
    }
  );
}

export function markdownLine(line: string, origin: string, locale: Locale) {
  const copy = messages[locale].agentContent;
  // `## 表格 \\{#tables}` sets the anchor on the page and is not part of the title.
  if (/^#{2,3} /.test(line)) return line.replace(/\s*\\?\{#[\w-]+\}$/, '');
  const example = line.match(/^<Preview example="([\w-]+)" \/>$/)?.[1];
  if (example) {
    if (!publicExampleIds.includes(example))
      throw new Error('Unknown example ' + example);
    const path = localizePath(locale, `/examples/${example}.md`);
    return `[${formatAgent(copy.exampleSource, { example })}](${origin}${path})`;
  }
  if (line === '<RegistryDemo />') {
    const stylesPath = localizePath(locale, '/components.md');
    const items = localizedRegistryItems(locale)
      .filter(({ name }) => !isStyleId(name))
      .map(({ name, title }) =>
        [
          `[${title}](${origin}/r/${name}.json)`,
          '',
          '```bash',
          `bunx --bun shadcn@4.21.4 add ${origin}/r/${name}.json`,
          '```',
        ].join('\n')
      );
    return [
      ...items,
      `[${messages[locale].header.nav.components}](${origin}${stylesPath})`,
    ].join('\n\n');
  }
  if (line === '<AgentPrompts />') {
    return localizedAgentPrompts(locale)
      .map(({ title, text }) => `### ${title}\n\n${text}`)
      .join('\n\n');
  }
  if (line === '<Changelog />') return changelogText(locale);
  const api = apiPageIn(line);
  if (api) return apiReference(api, locale);
  const recipe = recipePath(line);
  if (recipe) return `\`${fileName(recipe)}\`\n\n${recipeFence(recipe)}`;
  const demo = line.match(/^<RecipeDemo id="([\w-]+)" label="[^"]+" \/>$/)?.[1];
  if (demo) {
    const path = localizePath(locale, `/docs/${demo}`);
    return `[${copy.recipeDemoLink}](${origin}${path})`;
  }
  if (line === '<DocumentExample />') {
    const path = localizePath(locale, '/examples/content-state.md');
    return `[${copy.documentExampleLink}](${origin}${path})`;
  }
  const migration = line.match(/^<MigrateTool from="(\w+)" \/>$/)?.[1];
  if (migration) {
    const path = localizePath(locale, '/docs/migrate-' + migration);
    return `[${copy.migrateToolLink}](${origin}${path})`;
  }
  if (line === '<BlockGallery />') {
    const path = localizePath(locale, '/docs/blocks') + '#block-examples';
    return `[${copy.blockGalleryLink}](${origin}${path})`;
  }
  const install = line.match(/^<PmTabs packageName="([\w.:/@ -]+)" \/>$/)?.[1];
  if (install) return installCommands(install, copy);
  const framework = line.match(/^<Framework id="[\w-]+" label="([^"]+)">$/);
  if (framework) return '### ' + framework[1];
  // Wrappers that only lay out the page.
  if (/^(?:<\/?Frameworks?>|<div\b[^>]*>|<\/div>)$/.test(line)) return '';
  if (line === '</Callout>') return '';
  if (line.startsWith('<Callout'))
    return line.includes('warning') ? copy.warning : copy.note;
  if (/^\s*<\/?[A-Z]/.test(line))
    throw new Error('Missing Markdown rendering for ' + line);
  return absoluteLinks(line, origin, locale);
}

export function guide(
  entry: { slug: string; title: string; description: string },
  origin: string,
  locale: Locale
) {
  const source = readFileSync(join(root, docFile(locale, entry.slug)), 'utf8');
  const input = withManualText(source, locale);
  let fenced = false;
  const lines = input.split('\n').map((line) => {
    if (line.startsWith('```')) fenced = !fenced;
    return fenced ? line : markdownLine(line, origin, locale);
  });
  if (fenced) throw new Error('Unclosed example in ' + entry.slug);
  return `# ${entry.title}\n\n${entry.description}\n\n${lines.join('\n').trim()}\n`;
}
