import { describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { agentCommand } from '../scripts/agent.ts';
import {
  agentFiles,
  publicSource,
  siteOrigin,
} from '../site/lib/agent-content.ts';
import { agentPrompts } from '../site/lib/agent-prompts.ts';
import {
  blockCatalog,
  proPreviews,
  proPrice,
} from '../site/lib/block-catalog.ts';
import { docCatalog } from '../site/lib/doc-catalog.ts';
import {
  browserRoutes,
  discoveryLinks,
  pageMarkdown,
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
    expect(full).not.toContain('pack:core');
    expect(full).not.toContain('../heroui-editor.tgz');
    expect(full).toContain(proPrice);
    expect(full).toContain('sales have not opened');
  });

  test('internal links resolve to static resources or exact browser routes', () => {
    for (const source of files.values()) {
      for (const [, url] of source.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)) {
        const { origin: host, pathname } = new URL(url);
        // The homepage is served at `/` directly and has no redirects entry.
        if (host === origin && pathname !== '/' && !files.has(pathname)) {
          expect(redirects).toContain(pathname + ' / 200\n');
        }
      }
    }
    for (const item of blockCatalog)
      expect(redirects).toContain(`/blocks/${item.id} / 200\n`);
    expect(redirects).not.toContain('*');
    expect(redirects).not.toContain('.md ');
    expect(files.get('/robots.txt')).toContain(origin + '/sitemap.xml');
  });
});

test('every browser route advertises its own static Markdown and the site index', () => {
  for (const route of browserRoutes) {
    const path = pageMarkdown(route) ?? '';
    if (route !== '/')
      expect(redirects).toContain(route + '/ ' + route + ' 301\n');
    expect(files.has(path)).toBe(true);
    expect(files.get('/_headers')).toContain(
      route + '\n  Link: ' + discoveryLinks(route)
    );
    expect(discoveryLinks(route)).toContain('<' + path + '>; rel="alternate"');
    expect(discoveryLinks(route)).toContain('</llms.txt>; rel="describedby"');
  }
  expect(pageMarkdown('/blocks/unknown')).toBeUndefined();
});

describe('Source boundaries', () => {
  test('embeds only allowlisted free source and summarizes public demos', () => {
    for (const id of publicExampleIds) {
      expect(files.get(`/examples/${id}.md`)).toContain(
        publicSource(id).trimEnd()
      );
    }
    for (const { id, planned } of proPreviews) {
      expect(files.has(`/examples/${id}.md`)).toBe(false);
      expect(files.get(`/blocks/${id}.md`)).toContain(planned);
      expect(() => publicSource(id)).toThrow();
    }
    expect(full).not.toMatch(
      /FlashcardPreview|WorkspacePreview|\.zip\b|file:\/\/|\/home\//
    );
    expect(full).not.toMatch(/private preview|preview archive|not published/i);
    expect(full).not.toContain('authorized checkout');
  });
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
