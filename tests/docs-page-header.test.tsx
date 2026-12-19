import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  DocsPageHeader,
  docAssistantPrompt,
  docPublicUrl,
  openInChatGptUrl,
  openInClaudeUrl,
} from '../site/components/docs/page-header.tsx';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import { pagePath } from '../site/lib/doc-links.ts';
import { getDocPage } from '../site/lib/docs.ts';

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
    expect(html).not.toContain('Copy as Markdown for LLMs');
    expect(html).not.toContain('Open the raw Markdown page');
    expect(html).not.toContain('Ask questions about this page');
  } finally {
    scope.location = previous;
  }
});

test('Chinese copy page trigger uses the action label without explanation copy', () => {
  const page = getDocPage('introduction');
  expect(page).toBeDefined();
  if (!page) return;
  const scope = globalThis as { location?: unknown };
  const previous = scope.location;
  scope.location = new URL('http://localhost/zh-CN/docs/introduction');
  try {
    const html = renderToStaticMarkup(
      <SiteI18nProvider locale="zh-CN" path="/docs/introduction">
        <DocsPageHeader page={page} />
      </SiteI18nProvider>
    );
    expect(html).toContain('复制页面');
    expect(html).not.toContain('复制为面向 LLM 的 Markdown');
    expect(html).not.toContain('打开原始 Markdown 页面');
    expect(html).not.toContain('就本页内容提问');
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
