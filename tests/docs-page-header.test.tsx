import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  DocsPageHeader,
  docAssistantPrompt,
  docPublicUrl,
  openInChatGptUrl,
  openInClaudeUrl,
} from '../site/components/docs/page-header.tsx';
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
