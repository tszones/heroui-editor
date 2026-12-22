import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { EmailExportActions } from '../site/components/blocks/email-editor-panels.tsx';
import { EmailEditorPreview } from '../site/components/blocks/email-editor-preview.tsx';
import { EmailWorkbench } from '../site/components/blocks/email-workbench.tsx';
import { TemplateIndex } from '../site/components/blocks/template-index.tsx';
import { editorMessagesFor } from '../site/i18n/editor-messages.ts';
import { localizedBlocks } from '../site/i18n/localized-catalog.ts';
import { messages } from '../site/i18n/messages/index.ts';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import { blockCatalog } from '../site/lib/block-catalog.ts';
import {
  emailPreviewFragment,
  previewEmailDocument,
} from '../site/lib/email-document.ts';
import { assertMessageParity } from '../site/lib/i18n-check.ts';
import {
  appOnlyRoutes,
  browserRoutes,
  pageMarkdown,
} from '../site/lib/markdown-routes.ts';
import { EditorMessagesProvider } from '../src/editor-messages.tsx';

function renderLocale(
  locale: 'en' | 'zh-CN',
  path: string,
  node: React.ReactNode
) {
  return renderToStaticMarkup(
    <SiteI18nProvider locale={locale} path={path}>
      <EditorMessagesProvider messages={editorMessagesFor(locale)}>
        <Router base={locale === 'zh-CN' ? '/zh-CN' : ''} ssrPath={path}>
          {node}
        </Router>
      </EditorMessagesProvider>
    </SiteI18nProvider>
  );
}

test('email editor is a retired demo with localized copy and details', () => {
  const entry = blockCatalog.find((item) => item.id === 'email-editor');
  expect(entry?.access).toBe('retired');
  expect(messages.en.blockMeta['email-editor'].title).toBe(
    'Email template editor'
  );
  expect(messages['zh-CN'].blockMeta['email-editor'].title).toBe(
    '邮件模板编辑器'
  );
  expect(() => assertMessageParity()).not.toThrow();
  for (const locale of ['en', 'zh-CN'] as const) {
    const copy = messages[locale].blockPreviews.emailEditor;
    expect(copy.subjectLabel.length).toBeGreaterThan(0);
    expect(copy.previewCaption).toContain('600px');
    expect(copy.copyHtml.length).toBeGreaterThan(0);
    expect(copy.purchaseRequired.length).toBeGreaterThan(0);
    expect(copy.seed.subject).toContain('{{name}}');
    expect(copy.seed.markdown).toContain('{{product}}');
  }
  const localized = localizedBlocks('en').find(
    (item) => item.id === 'email-editor'
  );
  expect(localized?.title).toBe('Email template editor');
  expect(localized?.description).toContain('subject');
});

test('preview is one editable canvas with envelope fields and copy actions', () => {
  const html = renderLocale(
    'en',
    '/blocks/email-editor',
    <EmailEditorPreview />
  );
  expect(html).toContain('Subject');
  expect(html).toContain('Preview text');
  expect(html).toContain('email-sheet-label');
  expect(html).toContain('Email preview · 600px');
  expect(html).toContain('email-sheet-frame');
  expect(html).toContain('aria-labelledby="email-preview-caption"');
  expect(html).toContain('Copy HTML');
  expect(html).toContain('Copy plain text');
  expect(html).toContain('Variables');
  expect(html).toContain('data-email-sheet');
  expect(html.match(/data-email-preview/g)?.length).toBe(1);
  expect(html).toContain('data-editor-frame');
  expect(html).not.toContain('grid-cols-2');
  expect(html).not.toContain('h-72');
  expect(html).not.toContain('<iframe');
  expect(html).not.toContain('allow-same-origin');
  expect(html).not.toContain('localStorage');
  expect(html).not.toContain('Complete result example');
  expect(html).not.toContain('(planned)');
  expect(html).not.toContain('Buy Blocks Pro');
  expect(html).not.toContain('Blocks Pro pricing');
  expect(html).not.toContain('email-pro-line');
  expect(html).not.toContain('Stripe test mode');
  const copy = messages.en.blockPreviews.emailEditor;
  const fragment = emailPreviewFragment(
    previewEmailDocument({
      subject: copy.seed.subject,
      preheader: copy.seed.preheader,
      markdown: copy.seed.markdown,
    }).html
  );
  expect(fragment).toContain('Mina');
  expect(fragment).toContain('HeroUI Editor');
  expect(fragment).toContain('display:none;max-height:0;overflow:hidden');
});

test('preview renders Chinese labels and keeps both copy actions', () => {
  const html = renderLocale(
    'zh-CN',
    '/zh-CN/blocks/email-editor',
    <EmailEditorPreview />
  );
  expect(html).toContain('主题');
  expect(html).toContain('预览文本');
  expect(html).toContain('email-sheet-label');
  expect(html).toContain('邮件预览 · 600px');
  expect(html).toContain('复制 HTML');
  expect(html).toContain('复制纯文本');
  expect(html).toContain('变量');
  expect(html).not.toContain('Copy HTML');
  expect(html).not.toContain('Copy plain text');
  expect(html).not.toContain('Preview text');
  expect(html).not.toContain('<iframe');
  expect(html).not.toContain('localStorage');
  expect(html).not.toContain('完整效果示例');
  expect(html).not.toContain('计划中');
  expect(html).not.toContain('Blocks Pro 定价');
  expect(html).not.toContain('email-pro-line');
  const copy = messages['zh-CN'].blockPreviews.emailEditor;
  const fragment = emailPreviewFragment(
    previewEmailDocument({
      subject: copy.seed.subject,
      preheader: copy.seed.preheader,
      markdown: copy.seed.markdown,
    }).html
  );
  expect(fragment).toContain('Mina');
  expect(fragment).toContain('HeroUI Editor');
});

test('purchase required stays an inline hint instead of a sales footer', () => {
  const copy = messages.en.blockPreviews.emailEditor;
  const html = renderLocale(
    'en',
    '/blocks/email-editor',
    <EmailExportActions
      pending={null}
      purchaseRequired
      copy={copy}
      onCopy={() => undefined}
    />
  );
  expect(html).toContain(copy.purchaseRequired);
  expect(html).not.toContain('/pricing');
  expect(html).not.toContain('Buy Blocks Pro');
  expect(html).not.toContain('Complete result example');
});

test('email workbench drops the docs shell and keeps language entry points', () => {
  const html = renderLocale('en', '/blocks/email-editor', <EmailWorkbench />);
  expect(html).toContain('data-email-workbench');
  expect(html).toContain('href="/examples"');
  expect(html).toContain('data-email-sheet');
  expect(html).not.toContain('docs-sidebar');
  expect(html).not.toContain('docs-toc');
  expect(html).not.toContain('Copy page');
  expect(html).not.toContain('Licenses &amp; notices');
  expect(html).not.toContain('Licenses & notices');
  expect(html).not.toContain('Buy Blocks Pro');
  const workbench = renderLocale(
    'zh-CN',
    '/zh-CN/blocks/email-editor',
    <EmailWorkbench />
  );
  expect(workbench).toContain('Blocks Pro 已停售。');
  expect(workbench).toContain('email-sheet-label');
  expect(workbench).not.toContain('Blocks Pro 定价');
  expect(workbench).not.toContain('docs-sidebar');
});

test('templates index lists the free templates and says Pro is no longer sold', () => {
  for (const [locale, prefix, notice] of [
    ['en', '', 'Blocks Pro is no longer sold.'],
    ['zh-CN', '/zh-CN', 'Blocks Pro 已停售。'],
  ] as const) {
    const html = renderLocale(locale, '/blocks', <TemplateIndex />);
    expect(html).toContain(notice);
    expect(html).toContain(`href="${prefix}/purchases"`);
    expect(html).toContain(`href="${prefix}/blocks/click-to-edit"`);
    expect(html).not.toContain('/blocks/email-editor');
    expect(html).not.toMatch(/\$\d|\/pricing/);
  }
});

test('retired addresses stay open without Markdown or listings', () => {
  for (const route of ['/blocks', '/blocks/email-editor']) {
    expect(appOnlyRoutes).toContain(route);
    expect(browserRoutes).not.toContain(route);
    expect(pageMarkdown(route)).toBeUndefined();
  }
});
