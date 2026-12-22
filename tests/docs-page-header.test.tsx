import { expect, test } from 'bun:test';
import { Dropdown } from '@heroui/react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  DocsPageHeader,
  docAssistantPrompt,
  docPublicUrl,
  openInChatGptUrl,
  openInClaudeUrl,
  PageMenuItems,
} from '../site/components/docs/page-header.tsx';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import { pagePath } from '../site/lib/doc-links.ts';
import { getDocPage } from '../site/lib/docs.ts';

const menuDescriptions = {
  en: [
    'Puts Markdown on the clipboard',
    'Opens the raw page',
    'Asks about this page',
  ],
  'zh-CN': ['把 Markdown 放进剪贴板', '打开 Markdown 原文', '就这一页提问'],
} as const;

function renderActionMenu(locale: 'en' | 'zh-CN') {
  const page = getDocPage('introduction');
  if (!page) throw new Error('missing introduction page');
  return renderToStaticMarkup(
    <SiteI18nProvider locale={locale} path="/docs/introduction">
      <Dropdown.Menu aria-label="Page actions">
        <PageMenuItems
          title={page.title}
          slug={page.slug}
          markdown="/docs/introduction.md"
          template={false}
          templateIndex={false}
          examples={false}
        />
      </Dropdown.Menu>
    </SiteI18nProvider>
  );
}

test('docs page header folds Markdown actions into one Copy page menu trigger', () => {
  const page = getDocPage('introduction');
  expect(page).toBeDefined();
  if (!page) return;
  const scope = globalThis as { location?: unknown };
  const previous = scope.location;
  scope.location = new URL('http://localhost/docs/introduction');
  try {
    const html = renderToStaticMarkup(<DocsPageHeader page={page} />);
    expect(html).toContain('Copy page');
    expect(html).toContain('aria-haspopup="true"');
    expect(html).not.toMatch(/>Markdown<\/a>/);
  } finally {
    scope.location = previous;
  }
});

test('copy page menu renders a description slot for each action', () => {
  const html = renderActionMenu('en');
  const descriptions = [
    ...html.matchAll(
      /<span class="description" id="([^"]+)" data-slot="description" slot="description">([^<]*)<\/span>/g
    ),
  ];
  expect(descriptions).toHaveLength(4);
  for (const [, id] of descriptions) {
    expect(html).toContain(`aria-describedby="${id}`);
  }
  expect(html).toContain('>Copy page</');
  expect(html).toContain('>View as Markdown</');
  expect(html).toContain('>Open in ChatGPT</');
  expect(html).toContain('>Open in Claude</');
  for (const description of menuDescriptions.en) {
    expect(html).toContain(`>${description}</span>`);
  }
  expect(html.match(/>Asks about this page<\/span>/g)).toHaveLength(2);
  expect(html).toContain('href="/docs/introduction.md"');
  expect(html).toContain('https://chatgpt.com/?q=');
  expect(html).toContain('https://claude.ai/new?q=');
  expect(html).not.toContain('Copy as Markdown for LLMs');
});

test('Chinese copy page menu renders the same description slots', () => {
  const page = getDocPage('introduction');
  expect(page).toBeDefined();
  if (!page) return;
  const scope = globalThis as { location?: unknown };
  const previous = scope.location;
  scope.location = new URL('http://localhost/zh-CN/docs/introduction');
  try {
    const trigger = renderToStaticMarkup(
      <SiteI18nProvider locale="zh-CN" path="/docs/introduction">
        <DocsPageHeader page={page} />
      </SiteI18nProvider>
    );
    expect(trigger).toContain('复制页面');
    const html = renderActionMenu('zh-CN');
    expect(
      html.match(/data-slot="description" slot="description"/g)
    ).toHaveLength(4);
    expect(html).toContain('>复制页面</');
    expect(html).toContain('>查看 Markdown</');
    expect(html).toContain('>在 ChatGPT 中打开</');
    expect(html).toContain('>在 Claude 中打开</');
    for (const description of menuDescriptions['zh-CN']) {
      expect(html).toContain(`>${description}</span>`);
    }
    expect(html.match(/>就这一页提问<\/span>/g)).toHaveLength(2);
  } finally {
    scope.location = previous;
  }
});

test('assistant links encode the public page URL and prompt', () => {
  const slug = 'introduction';
  const title = 'Introduction';
  const prompt = docAssistantPrompt(title, slug);
  expect(docPublicUrl(slug)).toBe(
    'https://heroui-editor.tszones.com/docs/introduction'
  );
  expect(prompt).toContain(docPublicUrl(slug));
  expect(prompt).toContain(title);

  const chatGpt = openInChatGptUrl(title, slug);
  expect(chatGpt).toBe('https://chatgpt.com/?q=' + encodeURIComponent(prompt));
  expect(new URL(chatGpt).searchParams.get('q')).toBe(prompt);

  const claude = openInClaudeUrl(title, slug);
  expect(claude).toBe('https://claude.ai/new?q=' + encodeURIComponent(prompt));
  expect(new URL(claude).searchParams.get('q')).toBe(prompt);
});

test('template index keeps the /blocks canonical URL for public and assistant links', () => {
  expect(docPublicUrl('templates', 'en', true, true)).toBe(
    'https://heroui-editor.tszones.com/blocks'
  );
  expect(docPublicUrl('templates', 'zh-CN', true, true)).toBe(
    'https://heroui-editor.tszones.com/zh-CN/blocks'
  );
  const prompt = docAssistantPrompt('Templates', 'templates', 'en', true, true);
  expect(prompt).toContain('https://heroui-editor.tszones.com/blocks');
  expect(openInClaudeUrl('Templates', 'templates', 'en', true, true)).toContain(
    encodeURIComponent(prompt)
  );
});

test('example pages keep /examples paths for markdown, public and assistant links', () => {
  expect(pagePath('basic-editor', false, false, true)).toBe(
    '/examples/basic-editor'
  );
  expect(docPublicUrl('basic-editor', 'en', false, false, true)).toBe(
    'https://heroui-editor.tszones.com/examples/basic-editor'
  );
  expect(docPublicUrl('basic-editor', 'zh-CN', false, false, true)).toBe(
    'https://heroui-editor.tszones.com/zh-CN/examples/basic-editor'
  );
  const prompt = docAssistantPrompt(
    'Editor',
    'basic-editor',
    'en',
    false,
    false,
    true
  );
  expect(prompt).toContain(
    'https://heroui-editor.tszones.com/examples/basic-editor'
  );
  expect(prompt).not.toContain('/docs/basic-editor');
  expect(
    openInClaudeUrl('Editor', 'basic-editor', 'en', false, false, true)
  ).toContain(encodeURIComponent(prompt));
});

test('example page header hides descriptions but keeps title and actions', () => {
  const scope = globalThis as { location?: unknown };
  const previous = scope.location;
  scope.location = new URL('http://localhost/examples/basic-editor');
  try {
    const html = renderToStaticMarkup(
      <DocsPageHeader
        page={{
          slug: 'basic-editor',
          title: 'Editor',
          description: 'This description should stay hidden',
        }}
        examples
      />
    );
    expect(html).toContain('>Editor</h1>');
    expect(html).toContain('Copy page');
    expect(html).not.toContain('This description should stay hidden');
    expect(html).not.toContain('/docs/basic-editor');
    expect(html).toContain('Example navigation');
    expect(html).toContain('href="/examples/seeded-editor"');
    expect(html).not.toContain('href="/examples/basic-editor"');
  } finally {
    scope.location = previous;
  }
});
