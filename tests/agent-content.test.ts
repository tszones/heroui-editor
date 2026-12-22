import { describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { agentCommand } from '../scripts/agent.ts';
import { locales, localizePath } from '../site/i18n/config.ts';
import {
  agentFiles,
  publicSource,
  siteOrigin,
} from '../site/lib/agent-content.ts';
import { agentPrompts } from '../site/lib/agent-prompts.ts';
import { blockCatalog, retiredBlocks } from '../site/lib/block-catalog.ts';
import { docCatalog } from '../site/lib/doc-catalog.ts';
import { exampleCatalog } from '../site/lib/example-catalog.ts';
import {
  appOnlyRoutes,
  browserRoutes,
  discoveryLinks,
  htmlRoutes,
  pageMarkdown,
  redirectRoutes,
} from '../site/lib/markdown-routes.ts';
import { publicExampleIds } from '../site/lib/public-examples.ts';

const origin = siteOrigin();
const files = agentFiles(origin);
const full = files.get('/llms-full.txt') ?? '';
const redirects = files.get('/_redirects') ?? '';
const root = join(import.meta.dir, '..');

describe('Static documentation', () => {
  test('publishes every guide, keeps code fences and replaces interactive MDX', () => {
    const sources = readdirSync(join(root, 'site/docs')).filter((name) =>
      name.endsWith('.mdx')
    );
    expect(docCatalog.map(({ slug }) => slug + '.mdx').sort()).toEqual(
      sources.sort()
    );
    for (const page of docCatalog) {
      const path = `/docs/${page.slug}.md`;
      expect(files.get('/llms.txt')).toContain(origin + path);
      expect(files.get(path)).toStartWith('# ' + page.title + '\n');
      expect(full).toContain(files.get(path) ?? 'unregistered');
    }
    expect(full).not.toMatch(
      /<(Callout|AgentPrompts|PmTabs|Preview|BlockGallery|DocumentExample|RegistryDemo)\b/
    );
    expect(full).toContain('```tsx');
    expect(full).toContain('bun add heroui-editor');
    expect(full).toContain('published on npm');
    expect(full).not.toMatch(/heroui-editor@\d/);
    expect(full).not.toMatch(/not published/i);
    expect(full).not.toMatch(/尚未发布/);
    expect(full).not.toMatch(/private development/i);
    expect(files.has('/playground.md')).toBe(true);
    expect(files.has('/zh-CN/playground.md')).toBe(true);
    expect(full).not.toContain('pack:core');
    expect(full).not.toContain('../heroui-editor.tgz');
    expect(full).not.toMatch(/Blocks Pro|heroui-editor-pro|\$29(?!\d)|计划中/);
    expect(full).not.toContain('sales have not opened');
  });

  test('headings read the same as on the page, without anchor markers', () => {
    expect(files.get('/zh-CN/docs/blocks.md')).toContain('\n## 表格\n');
    for (const [path, source] of files)
      if (path.startsWith('/zh-CN/docs/'))
        expect(source).not.toMatch(/^#+ .*\{#/m);
    expect(files.get('/llms.txt')).toContain(`(${origin}/themes)`);
  });

  test('internal links resolve to static resources or written pages', () => {
    const pages = new Set(
      locales.flatMap((locale) =>
        [...htmlRoutes, ...redirectRoutes.keys(), ...appOnlyRoutes].map(
          (route) => localizePath(locale, route)
        )
      )
    );
    for (const source of files.values()) {
      for (const [, url] of source.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)) {
        const { origin: host, pathname } = new URL(url);
        if (host === origin && pathname !== '/mcp' && !files.has(pathname)) {
          expect(pages).toContain(pathname);
        }
      }
    }
    for (const item of blockCatalog)
      expect(pages).toContain(`/blocks/${item.id}`);
    expect(redirects).not.toContain('*');
    // Old Markdown addresses move on; no Markdown file is rewritten to HTML.
    expect(redirects).not.toMatch(/\.md \S+ 200/);
    for (const old of ['/blocks', '/blocks/flashcards'])
      expect(redirects).toContain(`${old}.md /examples.md 301\n`);
    expect(files.get('/robots.txt')).toContain(origin + '/sitemap.xml');
  });
});

test('localized account routes start from the app shell without Markdown resources', () => {
  expect(appOnlyRoutes).toEqual([
    '/login',
    '/register',
    '/forgot-password',
    '/reset-password',
    '/confirm-email',
    '/account',
    '/purchases',
    '/cli',
    '/admin',
    '/blocks',
    '/blocks/flashcards',
    '/blocks/workspace',
    '/blocks/email-editor',
  ]);
  for (const locale of locales) {
    for (const route of appOnlyRoutes) {
      const path = localizePath(locale, route);
      expect(pageMarkdown(path)).toBeUndefined();
      expect(redirects).toContain(`${path} /app 200\n`);
      expect(redirects).toContain(`${path}/ ${path} 301\n`);
      expect(files.has(path + '.md')).toBe(false);
      expect(files.get('/_headers')).not.toContain(`\n${path}\n  Link:`);
      expect(files.get('/sitemap.xml')).not.toContain(`${origin}${path}<`);
    }
  }
  for (const route of [
    '/docs/introduction',
    '/zh-CN/docs/introduction',
    '/playground',
    '/zh-CN/playground',
  ]) {
    // A rewrite would hide the page's own HTML file.
    expect(redirects).not.toMatch(new RegExp(`^${route} `, 'm'));
    expect(redirects).toContain(`${route}/ ${route} 301\n`);
  }
});

test('every browser route advertises its own static Markdown and the site index', () => {
  for (const route of browserRoutes) {
    const path = pageMarkdown(route) ?? '';
    if (route !== '/')
      expect(redirects).toMatch(new RegExp(`^${route}/ /\\S+ 301$`, 'm'));
    expect(files.has(path)).toBe(true);
    expect(headersFor(route).get('Link')).toBe(discoveryLinks(route) ?? '');
    expect(headersFor(path).has('Link')).toBe(false);
    expect(discoveryLinks(route)).toContain('<' + path + '>; rel="alternate"');
    expect(discoveryLinks(route)).toContain('</llms.txt>; rel="describedby"');
  }
  expect(pageMarkdown('/blocks/unknown')).toBeUndefined();
});

test('localized example detail routes have pages and static Markdown', () => {
  for (const locale of locales) {
    for (const entry of exampleCatalog) {
      const route = localizePath(locale, `/examples/${entry.id}`);
      const markdown = localizePath(locale, `/examples/${entry.id}.md`);
      expect(pageMarkdown(route)).toBe(markdown);
      expect(files.has(markdown)).toBe(true);
      expect(htmlRoutes).toContain(`/examples/${entry.id}`);
      expect(redirects).toContain(`${route}/ ${route} 301\n`);
      expect(files.has(route + '.md')).toBe(true);
    }
    const index = localizePath(locale, '/examples');
    expect(redirects).toContain(`${index}/ ${index} 301\n`);
    expect(files.get('/sitemap.xml')).toContain(`${origin}${index}<`);
  }
});

function parseHeaderRules(source: string) {
  const rules = new Map<string, string[]>();
  let current: string | undefined;
  for (const line of source.split('\n')) {
    if (!line) continue;
    if (line.startsWith(' ')) {
      if (!current) throw new Error('Indented header before a rule path');
      rules.get(current)?.push(line.trim());
      continue;
    }
    if (rules.has(line)) throw new Error('Duplicate _headers rule: ' + line);
    current = line;
    rules.set(line, []);
  }
  return rules;
}

/** `*` is any text and `:name` one path segment, as Cloudflare reads them. */
function matchHeaderRule(pattern: string, path: string) {
  const source = pattern
    .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    .replace(/:([a-z]\w*)/gi, '(?<$1>[^/]+)')
    .replace('*', '.*');
  return path.match(new RegExp(`^${source}$`));
}

function headersFor(path: string) {
  const headers = new Map<string, string>();
  const rules = [...parseHeaderRules(files.get('/_headers') ?? '')].sort(
    ([left], [right]) => (left < right ? -1 : left > right ? 1 : 0)
  );
  for (const [pattern, lines] of rules) {
    const match = matchHeaderRule(pattern, path);
    if (!match) continue;
    for (const line of lines) {
      if (line.startsWith('! ')) {
        headers.delete(line.slice(2));
        continue;
      }
      const separator = line.indexOf(':');
      const value = line
        .slice(separator + 1)
        .replace(/:([a-z]\w*)/gi, (text, name) => match.groups?.[name] ?? text);
      headers.set(line.slice(0, separator).trim(), value.trim());
    }
  }
  return headers;
}

test('_headers stays below the Cloudflare 100-rule limit', () => {
  const source = files.get('/_headers') ?? '';
  const rules = parseHeaderRules(source);
  // Leave headroom below Cloudflare Workers Static Assets' 100-rule ceiling.
  expect(rules.size).toBeLessThanOrEqual(60);
  expect(rules.size).toBeLessThanOrEqual(100);
  for (const [pattern, lines] of rules) {
    expect(pattern).not.toMatch(/^\/docs\/\*$/);
    for (const line of [pattern, ...lines])
      expect(line.length).toBeLessThan(2000);
  }
});

test('every static response carries the site-wide headers once', () => {
  const rules = parseHeaderRules(files.get('/_headers') ?? '');
  const names = (rules.get('/*') ?? []).map((line) => line.split(':')[0]);
  expect(names).toContain('Strict-Transport-Security');
  for (const path of ['/', '/cli', '/zh-CN/login', '/docs/introduction']) {
    const headers = headersFor(path);
    expect(headers.get('Content-Security-Policy')).toContain(
      "frame-ancestors 'self'"
    );
    expect(headers.get('X-Content-Type-Options')).toBe('nosniff');
  }
  // Cloudflare joins repeated headers with a comma.
  for (const [pattern, lines] of rules)
    if (pattern !== '/*')
      for (const line of lines) expect(names).not.toContain(line.split(':')[0]);
});

test('static agent resources declare exact Content-Type and nosniff', () => {
  for (const path of [
    '/docs/introduction.md',
    '/zh-CN/docs/blocks.md',
    '/examples/basic-editor.md',
    '/blocks/click-to-edit.md',
    '/skills/heroui-editor/SKILL.md',
  ]) {
    expect(headersFor(path).get('Content-Type')).toBe(
      'text/markdown; charset=utf-8'
    );
    expect(headersFor(path).get('X-Content-Type-Options')).toBe('nosniff');
  }
  for (const path of ['/llms.txt', '/llms-full.txt', '/robots.txt']) {
    expect(headersFor(path).get('Content-Type')).toBe(
      'text/plain; charset=utf-8'
    );
    expect(headersFor(path).get('X-Content-Type-Options')).toBe('nosniff');
  }
  for (const path of [
    '/r/registry.json',
    '/.well-known/agent-skills/index.json',
  ]) {
    expect(headersFor(path).get('Content-Type')).toBe(
      'application/json; charset=utf-8'
    );
    expect(headersFor(path).get('X-Content-Type-Options')).toBe('nosniff');
  }
  expect(headersFor('/sitemap.xml').get('Content-Type')).toBe(
    'application/xml; charset=utf-8'
  );
  // Extension rules must not turn HTML routes into Markdown responses.
  for (const path of ['/docs/introduction', '/zh-CN/docs/blocks', '/']) {
    expect(headersFor(path).get('Content-Type')).toBeUndefined();
  }
});

describe('Source boundaries', () => {
  test('embeds only allowlisted free source and summarizes public demos', () => {
    for (const id of publicExampleIds) {
      expect(files.get(`/examples/${id}.md`)).toContain(
        publicSource(id).trimEnd()
      );
    }
    for (const { id } of retiredBlocks) {
      expect(files.has(`/examples/${id}.md`)).toBe(false);
      expect(files.has(`/blocks/${id}.md`)).toBe(false);
      expect(files.get('/sitemap.xml')).not.toContain(`/blocks/${id}<`);
      expect(files.get('/llms.txt')).not.toContain(`/blocks/${id}`);
      expect(() => publicSource(id)).toThrow();
    }
    expect(full).not.toMatch(
      /FlashcardPreview|WorkspacePreview|\.zip\b|file:\/\/|\/home\//
    );
    expect(full).not.toMatch(/private preview|preview archive/i);
    expect(full).not.toContain('authorized checkout');
  });
});

test('llms-full identifies every resource without dropping markdown URLs', () => {
  expect(files.has('/zh-CN/llms-full.txt')).toBe(false);
  const excluded = new Set([
    '/llms-full.txt',
    '/llms.txt',
    '/index.md',
    '/_redirects',
    '/sitemap.xml',
    '/robots.txt',
    '/_headers',
    '/.well-known/mcp/resources.json',
  ]);
  const included = [...files.keys()].filter((path) => !excluded.has(path));
  for (const path of included) {
    const body = files.get(path) ?? '';
    const locale = path.startsWith('/zh-CN/') ? 'zh-CN' : 'en';
    const marker = `URL: ${origin}${path}\nLocale: ${locale}\nType: `;
    const at = full.indexOf(marker);
    expect(at).toBeGreaterThanOrEqual(0);
    expect(full.indexOf(body, at)).toBeGreaterThanOrEqual(at);
  }
  const markdownUrls = [...files.keys()]
    .filter((path) => path.endsWith('.md'))
    .filter(
      (path) =>
        path !== '/index.md' &&
        path !== '/zh-CN/index.md' &&
        path !== '/skills/heroui-editor/SKILL.md'
    )
    .map((path) => origin + path);
  for (const locale of locales)
    for (const { slug } of docCatalog)
      expect(markdownUrls).toContain(
        origin + localizePath(locale, `/docs/${slug}.md`)
      );
  for (const url of markdownUrls) expect(full).toContain(url);

  const guide = `URL: ${origin}/docs/comments.md\nLocale: en\nType: guide\n\n`;
  const example = `URL: ${origin}/examples/comments.md\nLocale: en\nType: example\n\n`;
  const zhGuide = `URL: ${origin}/zh-CN/docs/comments.md\nLocale: zh-CN\nType: guide\n\n`;
  const zhExample = `URL: ${origin}/zh-CN/examples/comments.md\nLocale: zh-CN\nType: example\n\n`;
  for (const marker of [guide, example, zhGuide, zhExample]) {
    expect(full.indexOf(marker)).toBeGreaterThanOrEqual(0);
  }
  expect(full.indexOf(guide)).not.toBe(full.indexOf(example));

  for (const [path, body] of files) {
    if (!path.endsWith('.json') || excluded.has(path)) continue;
    const fenced =
      '```json\n' + body + (body.endsWith('\n') ? '```\n' : '\n```\n');
    expect(full).toContain(fenced);
    expect(files.get(path)).toBe(body);
  }

  const intro = files.get('/docs/introduction.md') ?? '';
  const zhIntro = files.get('/zh-CN/docs/introduction.md') ?? '';
  expect(intro).not.toMatch(/anyone without a token/i);
  expect(intro).toMatch(/`heroui-editor` from npm/);
  expect(intro).not.toMatch(/heroui-editor@\d/);
  expect(intro).not.toMatch(/not published/i);
  expect(intro).toContain(`${origin}/docs/comments.md`);
  expect(intro).toContain(`${origin}/docs/roadmap.md`);
  expect(zhIntro).not.toContain('任何人都可以直接安装');
  expect(zhIntro).toContain('heroui-editor');
  expect(zhIntro).toContain('已发布');
  expect(zhIntro).not.toMatch(/heroui-editor@\d/);
  expect(zhIntro).not.toContain('尚未发布');
  expect(zhIntro).toContain(`${origin}/zh-CN/docs/comments.md`);
  expect(zhIntro).toContain(`${origin}/zh-CN/docs/roadmap.md`);
});

describe('Agent entry points', () => {
  test('both discovery paths point at the exact hashed skill bytes', () => {
    const json = files.get('/.well-known/agent-skills/index.json') ?? '';
    expect(files.get('/.well-known/skills/index.json')).toEqual(json);
    const {
      skills: [entry],
    } = JSON.parse(json);
    const skill = files.get(entry.url) ?? '';
    expect(entry.type).toBe('skill-md');
    expect(skill).toContain('name: heroui-editor');
    expect(skill).toContain('description: ' + entry.description);
    expect(skill).toContain('bun add heroui-editor');
    expect(skill).toContain('published on npm as `heroui-editor`');
    expect(skill).not.toMatch(/heroui-editor@\d/);
    expect(skill).not.toMatch(/not published/i);
    expect(skill).not.toMatch(/do not claim it can be installed from npm/i);
    expect(skill).not.toContain('pack:core');
    expect(entry.digest).toEqual(
      'sha256:' + createHash('sha256').update(skill).digest('hex')
    );
    expect(agentCommand(['skill'])).toEqual(skill);
  });

  test('offline CLI matches the browser resources and rejects unlisted inputs', () => {
    expect(JSON.parse(agentCommand(['list', '--json']) ?? '').examples).toEqual(
      publicExampleIds
    );
    expect(agentCommand(['docs', 'editor'])).toEqual(
      files.get('/docs/editor.md')
    );
    expect(agentCommand(['example', 'sheet-editor'])).toEqual(
      publicSource('sheet-editor')
    );
    for (const { id, text } of agentPrompts) {
      expect(agentCommand(['prompt', id])).toEqual(text);
      expect(full).toContain(text);
    }
    for (const args of [
      ['example', 'flashcards'],
      ['docs', '../pricing'],
      ['example', '../src/index'],
      ['skill', 'other'],
    ]) {
      expect(agentCommand(args)).toBeUndefined();
    }
  });
});
