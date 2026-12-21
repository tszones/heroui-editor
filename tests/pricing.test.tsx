import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { messages } from '../site/i18n/messages/index.ts';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import { freeBlocks, proPreviews } from '../site/lib/block-catalog.ts';
import { PricingPage } from '../site/pages/pricing.tsx';

function renderPricing() {
  return renderToStaticMarkup(
    <Router ssrPath="/pricing">
      <PricingPage />
    </Router>
  );
}

function renderZhPricing() {
  return renderToStaticMarkup(
    <SiteI18nProvider locale="zh-CN" path="/pricing">
      <Router base="/zh-CN" ssrPath="/pricing">
        <PricingPage />
      </Router>
    </SiteI18nProvider>
  );
}

test('pricing links to each demo under the correct offer', () => {
  const [core, pro] = renderPricing().split('Blocks Pro</h2>');
  expect(core).toContain('Editor core');
  for (const entry of freeBlocks) {
    expect(core).toContain('href="/blocks/' + entry.id + '"');
  }
  for (const entry of proPreviews) {
    expect(pro).toContain('href="/blocks/' + entry.id + '"');
    expect(pro).toContain(entry.title);
  }
});

test('Core stays free and Blocks Pro costs $29 once per developer', () => {
  const html = renderPricing();
  const [core, pro] = html.split('Blocks Pro</h2>');
  expect(core).toContain('Free');
  expect(core).toContain('href="/docs/source-registry"');
  expect(core).toContain('Install heroui-editor from npm');
  expect(core).not.toMatch(/heroui-editor@\d/);
  expect(core).not.toContain('not published');
  expect(core).not.toContain('private development');
  expect(html).not.toContain('bun add heroui-editor');
  expect(pro).toContain('12 months of updates');
  expect(pro).toContain(
    'After purchase, install and update with the heroui-editor-pro CLI'
  );
  expect(pro.match(/\$\d+/g)).toEqual(['$29']);
  expect(pro).toContain('one-time payment per developer');
  expect(pro).toContain('Source code, integration guides and tests');
  expect(html).toContain('No automatic renewal');
  expect(html).not.toContain('Complete result example');
  expect(html.split(messages.en.pricing.pro.body)).toHaveLength(2);
  expect(html).not.toContain('Sales have not opened');
  expect(html).not.toContain('Preview only');
});

test('pricing and Pro preview details expose purchase entry and preview links', () => {
  const html = renderPricing();
  expect(
    html.match(/<button[^>]*>.*?Buy Blocks Pro.*?<\/button>/g)
  ).toHaveLength(1);
  expect(html).toContain('href="/blocks/flashcards"');
  expect(html).toContain('Try a Pro preview');
  expect(html).not.toMatch(/<form|<button[^>]*>.*?download=/);
  const destinations = Array.from(
    html.matchAll(/href="([^"]+)"/g),
    (match) => match[1]
  );
  for (const href of destinations)
    expect(href).toMatch(
      /^(?:\/(?:docs\/source-registry$|blocks\/)|mailto:support@tszones\.com$|https:\/\/github\.com\/tszones\/heroui-editor\/(?:issues|releases))/
    );
  expect(messages['zh-CN'].checkout.notReady).toBe('暂时还没上线');
});

test('Chinese pricing uses localized purchase copy without preview-only claims', () => {
  const zh = renderZhPricing();
  expect(zh.match(/购买 Blocks Pro/g)).toHaveLength(1);
  expect(zh.split(messages['zh-CN'].pricing.pro.body)).toHaveLength(2);
  expect(zh).not.toContain('完整效果示例');
  expect(zh).toContain('每位开发者一次性买断');
  expect(zh).toContain('购买后通过 heroui-editor-pro CLI 安装和更新');
  expect(zh).toContain('从 npm 安装 heroui-editor');
  expect(zh).not.toMatch(/heroui-editor@\d/);
  expect(zh).not.toContain('尚未发布');
  expect(zh).not.toContain('私有开发');
  expect(zh).toContain('href="/zh-CN/blocks/flashcards"');
  expect(zh).toContain('试用 Pro 预览');
  expect(zh).not.toContain('尚未开放售卖');
  expect(zh).not.toContain('仅预览');
});

test('pricing license lists the support email as a mailto link in both locales', () => {
  const en = renderPricing();
  expect(en).toContain('>Support</dt>');
  expect(en).toContain('href="mailto:support@tszones.com"');
  expect(en).toContain('>support@tszones.com</a>');

  const zh = renderZhPricing();
  expect(zh).toContain('>支持</dt>');
  expect(zh).toContain('href="mailto:support@tszones.com"');
  expect(zh).toContain('>support@tszones.com</a>');
});
