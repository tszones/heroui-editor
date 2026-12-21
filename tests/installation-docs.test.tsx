import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { PmTabs } from '../site/components/docs/pm-tabs.tsx';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';

const commands = [
  'bun add heroui-editor',
  'npm install heroui-editor',
  'pnpm add heroui-editor',
  'yarn add heroui-editor',
];

const sources = {
  en: new URL('../site/docs/installation.mdx', import.meta.url),
  'zh-CN': new URL('../site/docs/zh-CN/installation.mdx', import.meta.url),
} as const;
const tabsSource = readFileSync(
  new URL('../site/components/docs/pm-tabs.tsx', import.meta.url),
  'utf8'
);

test('installation guides publish heroui-editor with four package-manager commands', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    const source = readFileSync(sources[locale], 'utf8');
    expect(source).toContain('<PmTabs packageName="heroui-editor" />');
    expect(source).toContain(
      locale === 'en' ? 'published on npm' : '已发布到 npm'
    );
    expect(source).not.toMatch(/heroui-editor@\d/);
    expect(source).toContain(locale === 'en' ? 'compiled ESM' : '编译后的 ESM');
    expect(source).toContain('src/');
    expect(source).toContain('ES2023.Intl');
    expect(source).toContain('ESNext.Disposable');
    expect(source).toContain("import { Editor } from 'heroui-editor'");
    expect(source).toContain('@heroui/styles');
    expect(source).toContain('heroui-editor/styles.css');
    expect(source).toContain('React 19');
    expect(source).toContain('bunx heroui-editor-pro login');
    expect(source).toContain('bunx heroui-editor-pro install');
    expect(source).toContain('HEROUI_EDITOR_PRO_TOKEN');
    expect(source).toContain('](/purchases)');
    expect(source).toContain('Document Workspace');
    expect(source).toContain('Flashcard Studio');
    expect(source).toContain(
      locale === 'en' ? '12 months of updates' : '12 个月更新'
    );
    expect(source).toContain(
      locale === 'en'
        ? 'Email Template Editor is a public preview and is not included'
        : 'Email Template Editor 仅提供公开预览，不包含在包内'
    );
    expect(source).not.toMatch(
      /not published|尚未发布|private development|私有开发|planned package|没有公开/
    );
    const html = renderToStaticMarkup(
      <SiteI18nProvider locale={locale} path="/docs/installation">
        <PmTabs packageName="heroui-editor" />
      </SiteI18nProvider>
    );
    // HeroUI Tabs SSR only mounts the selected panel. The component source
    // still has every command, and the tab list exposes the other managers.
    for (const command of commands) expect(tabsSource).toContain(command);
    expect(html).toContain('bun add heroui-editor');
    expect(html).toContain('>npm</div>');
    expect(html).toContain('>pnpm</div>');
    expect(html).toContain('>yarn</div>');
    expect(html).toContain(locale === 'en' ? 'Copy code' : '复制代码');
  }
});
