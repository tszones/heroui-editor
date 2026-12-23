import { describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { locales, localizePath } from '../site/i18n/config.ts';
import { agentFiles } from '../site/lib/agent-content.ts';
import { guide } from '../site/lib/agent-markdown.ts';
import { docCatalog } from '../site/lib/doc-catalog.ts';
import { proPages } from '../site/lib/doc-catalog-pro.ts';
import { docFile } from '../site/lib/doc-file.ts';
import { createDocSearchIndex } from '../site/lib/doc-search.ts';
import { redirectRules } from '../site/lib/markdown-routes.ts';
import { offerOnSale, pageOffer } from '../site/lib/offer.ts';
import { proCliVersion } from '../site/lib/pro-cli.ts';
import {
  guideTexts,
  type ManualText,
  manualFile,
  manualFolder,
  manualParts,
  manualPartsOn,
  manualRelease,
  withCliVersion,
  withManualText,
} from '../site/lib/pro-manual.ts';
import { sitemap } from '../site/lib/site-sitemap.ts';

const origin = 'https://example.com';
const root = join(import.meta.dir, '..');
const page = (locale: (typeof locales)[number], slug: string) =>
  readFileSync(join(root, docFile(locale, slug)), 'utf8');
const text = (name: ManualText, locale: (typeof locales)[number]) =>
  readFileSync(join(manualFolder, manualFile(name, locale)), 'utf8');
const words = (source: string) => source.replace(/\s+/g, ' ').trim();

test('the manual can be found exactly while its product is on sale', () => {
  const onSale = offerOnSale !== null;
  const listed = new Set<string>(docCatalog.map(({ slug }) => slug));
  const files = agentFiles(origin);
  const map = sitemap(origin);
  const everything = [...files].map((file) => file.join('\n')).join('\n');
  for (const { slug } of proPages) {
    expect(listed.has(slug)).toBe(onSale);
    for (const locale of locales) {
      const path = localizePath(locale, `/docs/${slug}`);
      expect(files.has(path + '.md')).toBe(onSale);
      expect(map.includes(`<loc>${origin}${path}</loc>`)).toBe(onSale);
      expect(redirectRules().includes(`${path}/ `)).toBe(onSale);
    }
    expect(everything.includes(`/docs/${slug}`)).toBe(onSale);
  }
  expect(everything.includes('heroui-editor-page')).toBe(onSale);
});

test('every page of the manual is listed in both languages', () => {
  for (const folder of ['site/docs/pro', 'site/docs/zh-CN/pro'])
    expect(readdirSync(join(root, folder)).sort()).toEqual(
      proPages.map(({ slug }) => `${slug}.mdx`).sort()
    );
});

describe('one text for the archive and the site', () => {
  test('the texts are the ones taken from the archive', () => {
    for (const [file, sha256] of Object.entries(manualRelease().texts)) {
      const copied = readFileSync(join(manualFolder, file));
      const now = createHash('sha256').update(copied).digest('hex');
      // Change the README in the archive, then run `bun run pro-manual`.
      expect(`${file} ${now}`).toBe(`${file} ${sha256}`);
    }
  });

  test('the manual describes the version that is sold', () => {
    expect(manualRelease().version).toBe(pageOffer.version);
  });

  test('every part of each manual is on one page', () => {
    const expected = [
      ...guideTexts.flatMap((guide) =>
        manualParts('en', guide).map(({ id }) => id)
      ),
      'compatibility',
      'files',
    ].sort();
    for (const locale of locales)
      expect(
        proPages.flatMap(({ slug }) => manualPartsOn(page(locale, slug))).sort()
      ).toEqual(expected);
  });

  test('no word of the README is lost or changed on the way', () => {
    for (const locale of locales) {
      const shown = proPages
        .map(({ slug }) => withManualText(page(locale, slug), locale))
        .join('\n');
      expect(shown).not.toMatch(/<\/?(?:details|summary|FromArchive)\b/);
      const all = words(shown);
      for (const guide of guideTexts) {
        const readme = withCliVersion(text(guide, locale));
        const paragraphs = [
          ...readme.slice(readme.indexOf('\n## ')).split('\n\n'),
          ...(guide === 'README'
            ? text('COMPATIBILITY', locale).split('\n\n').slice(1)
            : []),
        ]
          // Links lead to pages of the site, headings get an anchor.
          .map((part) => words(part).replace(/\]\((?!https?:).*$/, ']'))
          .filter((part) => !/^<\/?details>|^$/.test(part));
        expect(paragraphs.length).toBeGreaterThan(guide === 'README' ? 60 : 40);
        for (const part of paragraphs) expect(all).toContain(part);
      }
    }
  });

  test('both languages name the same tested versions', () => {
    const versions = (locale: (typeof locales)[number]) =>
      text('COMPATIBILITY', locale)
        .split('\n')
        .filter((line) => line.startsWith('|'))
        .map((line) => line.match(/\d+(?:\.\d+)*|`[^`]+`/g));
    expect(versions('zh-CN')).toEqual(versions('en'));
  });
});

test('pnpm is told which version to install', () => {
  // pnpm 11 and later pass over versions published in the last 24 hours.
  const bare =
    /pnpm (?:add|dlx|install|i) (?:-\S+ )*heroui-editor[\w-]*(?![\w-]|@\d)/;
  expect('pnpm dlx heroui-editor-pro add').toMatch(bare);
  expect('pnpm add heroui-editor@0.8.0').not.toMatch(bare);
  expect('pnpm dlx heroui-editor-pro@0.1.3 add').not.toMatch(bare);
  for (const locale of locales)
    for (const { slug } of proPages)
      expect(withManualText(page(locale, slug), locale)).not.toMatch(bare);
  for (const [slug, command] of [
    ['pro-install', 'login'],
    ['pro-install', 'add'],
    ['pro-license', 'update'],
  ])
    for (const locale of locales)
      expect(withManualText(page(locale, slug), locale)).toContain(
        `\`pnpm dlx heroui-editor-pro@${proCliVersion} ${command}\``
      );
});

test('links inside the manual reach a heading that exists', () => {
  const index = (locale: (typeof locales)[number]) =>
    new Map(
      createDocSearchIndex(
        proPages,
        Object.fromEntries(
          proPages.map(({ slug }) => [
            `../docs/${slug}.mdx`,
            withManualText(page(locale, slug), locale),
          ])
        )
      ).map(({ page: { slug }, sections }) => [
        slug as string,
        sections.map(({ id }) => id),
      ])
    );
  const english = index('en');
  for (const locale of locales) {
    const headings = index(locale);
    expect(headings).toEqual(english);
    let links = 0;
    for (const { slug } of proPages)
      for (const [, target, id] of withManualText(
        page(locale, slug),
        locale
      ).matchAll(/\]\(\/docs\/(pro-[\w-]+)(?:#([\w-]+))?\)/g)) {
        links++;
        expect(headings.has(target)).toBe(true);
        if (id) expect(headings.get(target)).toContain(id);
      }
    expect(links).toBeGreaterThan(5);
  }
});

test('assistants get the same manual as Markdown', () => {
  for (const locale of locales)
    for (const entry of proPages) {
      const markdown = guide(entry, origin, locale);
      expect(markdown).not.toMatch(/<FromArchive|\{#/);
      expect(markdown).not.toMatch(/\]\((?!https?:)/);
    }
  const server = proPages.find(({ slug }) => slug === 'pro-server');
  if (!server) throw new Error('No page about the server');
  const zh = guide(server, origin, 'zh-CN');
  expect(zh).toContain('## 存到自己的服务器\n');
  expect(zh).toContain('### 谁在写\n');
  expect(zh).toContain(
    `(${origin}/zh-CN/docs/pro-share.md#share-a-page-with-readers)`
  );
});

test('the product page and the manual lead to each other', () => {
  expect(page('en', 'pro-overview')).toContain('](/pro)');
  const details = readFileSync(
    join(root, 'site/components/pro/details.tsx'),
    'utf8'
  );
  expect(details).toContain('/docs/pro-overview');
});
