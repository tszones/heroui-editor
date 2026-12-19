import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { EmailEditorPreview } from '../site/components/blocks/email-editor-preview.tsx';
import { ProOfferDetails } from '../site/components/blocks/pro-offer.tsx';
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
import { browserRoutes, pageMarkdown } from '../site/lib/markdown-routes.ts';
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

test('email editor preview is a Pro preview with localized copy and details', () => {
  const entry = blockCatalog.find((item) => item.id === 'email-editor');
  expect(entry?.access).toBe('preview');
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
    expect(copy.copyHtml.length).toBeGreaterThan(0);
    expect(copy.seed.subject).toContain('{{name}}');
    expect(copy.seed.markdown).toContain('{{product}}');
    expect(
      messages[locale].blockPreviews.proOffer.details['email-editor']
    ).toBeDefined();
  }
  const localized = localizedBlocks('en').find(
    (item) => item.id === 'email-editor'
  );
  expect(localized?.title).toBe('Email template editor');
  expect(localized?.description).toContain('subject');
});

test('preview renders HeroUI fields, copy buttons and a sandboxed email iframe in English', () => {
  const html = renderLocale(
    'en',
    '/blocks/email-editor',
    <EmailEditorPreview />
  );
  expect(html).toContain('Subject');
  expect(html).toContain('Preheader');
  expect(html).toContain('Body');
  expect(html).toContain('Copy HTML');
  expect(html).toContain('Copy plain text');
  expect(html).toContain('data-email-preview');
  expect(html).not.toContain('<iframe');
  expect(html).not.toContain('allow-same-origin');
  expect(html).not.toContain('localStorage');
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
  expect(html).toContain('邮件主题');
  expect(html).toContain('预抬头');
  expect(html).toContain('正文');
  expect(html).toContain('复制 HTML');
  expect(html).toContain('复制纯文本');
  expect(html).not.toContain('Copy HTML');
  expect(html).not.toContain('Copy plain text');
  expect(html).toContain('邮件预览');
  expect(html).not.toContain('<iframe');
  expect(html).not.toContain('localStorage');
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

test('templates index and purchase details include the email editor preview', () => {
  const enIndex = renderLocale(
    'en',
    '/blocks',
    <TemplateIndex entries={localizedBlocks('en')} />
  );
  expect(enIndex).toContain('Email template editor');
  expect(enIndex).toContain('href="/blocks/email-editor"');
  const zhIndex = renderLocale(
    'zh-CN',
    '/blocks',
    <TemplateIndex entries={localizedBlocks('zh-CN')} />
  );
  expect(zhIndex).toContain('邮件模板编辑器');
  expect(zhIndex).toContain('href="/zh-CN/blocks/email-editor"');
  const entry = localizedBlocks('en').find(
    (item) => item.id === 'email-editor'
  );
  if (!entry) throw new Error('Missing email editor preview entry');
  const offer = renderToStaticMarkup(
    <SiteI18nProvider locale="en" path="/blocks/email-editor">
      <ProOfferDetails entry={entry} />
    </SiteI18nProvider>
  );
  expect(offer).toContain('Email export sample');
  expect(offer).toContain('Buy Blocks Pro');
});

test('email editor routes and markdown exist in both locales', () => {
  expect(browserRoutes).toContain('/blocks/email-editor');
  expect(browserRoutes).toContain('/zh-CN/blocks/email-editor');
  expect(pageMarkdown('/blocks/email-editor')).toBe('/blocks/email-editor.md');
  expect(pageMarkdown('/zh-CN/blocks/email-editor')).toBe(
    '/zh-CN/blocks/email-editor.md'
  );
});
