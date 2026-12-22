import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import AiDiffExample from '../site/examples/ai-diff.tsx';
import BareCompositionExample from '../site/examples/bare-composition.tsx';
import CommandsExample from '../site/examples/commands.tsx';
import CommentsExample from '../site/examples/comments.tsx';
import ContentStateExample from '../site/examples/content-state.tsx';
import CustomCompositionExample from '../site/examples/custom-composition.tsx';
import CustomThemeExample from '../site/examples/custom-theme.tsx';
import MarkdownExample from '../site/examples/markdown.tsx';
import { editorMessagesFor } from '../site/i18n/editor-messages.ts';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import { EditorMessagesProvider } from '../src/editor-messages.tsx';

function renderExamples(locale: 'en' | 'zh-CN') {
  const examples = (
    <>
      <AiDiffExample />
      <CommentsExample />
      <CommandsExample />
      <ContentStateExample />
      <MarkdownExample />
      <CustomThemeExample />
      <CustomCompositionExample />
      <BareCompositionExample />
    </>
  );
  return renderToStaticMarkup(
    <SiteI18nProvider locale={locale} path="/examples/ai-diff">
      <EditorMessagesProvider messages={editorMessagesFor(locale)}>
        {examples}
      </EditorMessagesProvider>
    </SiteI18nProvider>
  );
}

function source(name: string) {
  return readFileSync(new URL(`../site/${name}`, import.meta.url), 'utf8');
}

function buttonLabels(html: string) {
  return [...html.matchAll(/<button\b[\s\S]*?<\/button>/gi)].map((match) =>
    match[0]
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  );
}

describe('gallery example actions', () => {
  test('Chinese chrome is translated and the sample sentence is not', () => {
    const html = renderExamples('zh-CN');
    expect(html).toContain('建议修改');
    expect(html).toContain('>导出<');
    expect(html).toContain('aria-label="撤销"');
    expect(html).toContain('重置示例文档');
    expect(buttonLabels(html)).toEqual(
      expect.arrayContaining(['标题 2', '正文', '加粗'])
    );
    expect(html).toContain('保存快照');
    expect(html).toContain('恢复快照');
    expect(html).toContain('实时 Lexical JSON');
    expect(html).toContain('Markdown 原文');
    expect(html).toContain('导出 Markdown');
    expect(html).toContain('导入 Markdown');
    expect(html).toContain('使用深色主题');
    expect(html).toContain('自定义文档');
    expect(html).toContain('最简自定义文档');
    expect(html).not.toContain('Suggest edits');
    expect(html).not.toContain('Reset example document');
    expect(html).not.toContain('>Heading 2<');
    expect(html).not.toContain('Save snapshot');
    expect(html).not.toContain('Use dark theme');
    expect(html).not.toContain('Export Markdown');
    expect(html).not.toContain('aria-label="Undo"');
  });

  test('English gallery actions stay English', () => {
    const html = renderExamples('en');
    expect(html).toContain('Suggest edits');
    expect(html).toContain('>Export<');
    expect(html).toContain('aria-label="Undo"');
    expect(html).toContain('Reset example document');
    expect(buttonLabels(html)).toEqual(
      expect.arrayContaining(['Heading 2', 'Text', 'Bold'])
    );
    expect(html).toContain('Save snapshot');
    expect(html).toContain('Export Markdown');
    expect(html).toContain('Use dark theme');
    expect(html).toContain('Custom document');
    expect(html).not.toContain('建议修改');
    expect(html).not.toContain('重置示例文档');
    expect(html).not.toContain('保存快照');
    expect(html).not.toContain('使用深色主题');
  });

  test('closed export menu copy stays in the catalog, not the example file', () => {
    const example = source('examples/ai-diff.tsx');
    const zh = source('i18n/messages/zh-CN/example-actions.ts');
    const en = source('i18n/messages/en/example-actions.ts');
    expect(example).toContain('{actions.plainText}');
    expect(example).not.toContain('Plain text');
    expect(example).not.toContain('Suggest edits');
    expect(example).toContain('Launch notes');
    expect(source('examples/comments.tsx')).toContain(
      'The draft is ready for review.'
    );
    expect(zh).toContain("plainText: '纯文本'");
    expect(en).toContain("plainText: 'Plain text'");
  });
});
