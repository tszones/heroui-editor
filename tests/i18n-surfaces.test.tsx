import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { I18nProvider } from '@heroui/react';
import { createEditor } from 'lexical';
import { renderToStaticMarkup } from 'react-dom/server';
import ClickToEdit from '../site/examples/click-to-edit.tsx';
import SheetEditor from '../site/examples/sheet-editor.tsx';
import { editorMessagesFor } from '../site/i18n/editor-messages.ts';
import { CommentsPanel } from '../src/comment-panel.tsx';
import {
  EditorMessagesProvider,
  resolveEditorMessages,
} from '../src/editor-messages.tsx';
import { filterSlashItems, slashItems } from '../src/slash-menu-items.ts';
import { localizeSlashItems } from '../src/slash-menu-labels.ts';
import { SuggestionsPanel } from '../src/suggestion-panel.tsx';

const zhMessages = resolveEditorMessages(editorMessagesFor('zh-CN'));

function idsFor(query: string, localized = zhMessages) {
  return filterSlashItems(query, localizeSlashItems(slashItems, localized)).map(
    (item) => item.id
  );
}

describe('slash menu localization', () => {
  test('letters that a pinyin keyboard keeps apart still find a block', () => {
    const found = filterSlashItems('q u o', slashItems).map(({ id }) => id);
    expect(found).toEqual(
      filterSlashItems('quo', slashItems).map(({ id }) => id)
    );
    expect(found).toContain('quote');
  });

  test('Chinese labels stay searchable in Chinese and English', () => {
    const items = localizeSlashItems(slashItems, zhMessages);
    expect(items.find((item) => item.id === 'table')?.label).toBe('表格');
    expect(items.find((item) => item.id === 'image')?.label).toBe('图片');
    expect(items.find((item) => item.id === 'columns')?.label).toBe('三栏');
    expect(items.find((item) => item.id === 'card')?.label).toBe('卡片');
    expect(items.find((item) => item.id === 'collapsible')?.label).toBe(
      '折叠区'
    );
    expect(items.find((item) => item.id === 'split')?.hint).toBe('并排');
    expect(items.find((item) => item.id === 'card')?.hint).toBe('标题 / 正文');
    expect(items.find((item) => item.id === 'collapsible')?.hint).toBe('折叠');
    expect(idsFor('表格')).toEqual(['table']);
    expect(idsFor('图片')).toEqual(['image']);
    expect(idsFor('table')).toContain('table');
    expect(idsFor('image')).toContain('image');
    expect(idsFor('three columns')).toContain('columns');
    expect(idsFor('side by side')).toContain('split');
    expect(idsFor('title / body')).toContain('card');
    expect(idsFor('toggle')).toContain('collapsible');
  });

  test('English labels stay English when searching in either Chinese script', () => {
    const items = localizeSlashItems(slashItems, resolveEditorMessages());
    expect(items.find((item) => item.id === 'table')?.label).toBe('Table');
    expect(items.find((item) => item.id === 'image')?.label).toBe('Image');
    expect(items.find((item) => item.id === 'columns')?.label).toBe(
      'Three columns'
    );
    expect(items.find((item) => item.id === 'split')?.hint).toBe(
      'side by side'
    );
    expect(idsFor('table', resolveEditorMessages())).toContain('table');
    expect(idsFor('表格', resolveEditorMessages())).toContain('table');
    expect(idsFor('程式碼', resolveEditorMessages())).toContain('code');
    expect(
      items.find((item) => item.id === 'table')?.aliases ?? []
    ).not.toContain('表格');
  });
});

describe('review panels follow the editor locale', () => {
  const editor = createEditor();

  test('Chinese provider localizes comments and suggestions', () => {
    const html = renderToStaticMarkup(
      <EditorMessagesProvider messages={editorMessagesFor('zh-CN')}>
        <CommentsPanel editor={editor} />
        <SuggestionsPanel editor={editor} />
      </EditorMessagesProvider>
    );
    expect(html).toContain('评论');
    expect(html).toContain('选中文字并选择');
    expect(html).toContain('建议修改');
    expect(html).toContain('没有待处理的建议。');
    expect(html).not.toContain('Suggested changes');
    expect(html).not.toContain('>Comments<');
  });

  test('English stays English unless a caller overrides one label', () => {
    const english = renderToStaticMarkup(
      <>
        <CommentsPanel editor={editor} />
        <SuggestionsPanel editor={editor} />
      </>
    );
    expect(english).toContain('Comments');
    expect(english).toContain('Suggested changes');
    expect(english).toContain('No pending suggestions.');
    expect(english).not.toContain('建议修改');
    const custom = renderToStaticMarkup(
      <EditorMessagesProvider messages={editorMessagesFor('zh-CN')}>
        <SuggestionsPanel editor={editor} messages={{ panelTitle: 'Custom' }} />
      </EditorMessagesProvider>
    );
    expect(custom).toContain('Custom');
    expect(custom).toContain('没有待处理的建议。');
  });
});

function exampleSource(name: string) {
  return readFileSync(
    new URL(`../site/examples/${name}`, import.meta.url),
    'utf8'
  );
}

function renderTemplates(locale: 'en' | 'zh-CN') {
  return renderToStaticMarkup(
    <I18nProvider locale={locale}>
      <EditorMessagesProvider messages={editorMessagesFor(locale)}>
        <ClickToEdit />
        <SheetEditor />
      </EditorMessagesProvider>
    </I18nProvider>
  );
}

describe('template action buttons', () => {
  test('Chinese chrome is translated and the sample sentence is not', () => {
    const html = renderTemplates('zh-CN');
    const click = exampleSource('click-to-edit.tsx');
    const sheet = exampleSource('sheet-editor.tsx');
    expect(html).toContain('编辑');
    expect(html).toContain('编辑简报');
    expect(html).toContain('Bring the paperback edition');
    expect(html).toContain('data-table-label="表格"');
    expect(html).not.toContain('>Edit<');
    expect(html).not.toContain('Edit brief');
    expect(html).toContain('读者调研');
    expect(html).not.toContain('Reader research');
    expect(click).toContain("cancel: '取消'");
    expect(click).toContain("save: '保存'");
    expect(click).toContain("empty: '添加备注'");
    expect(click).toContain('{actions.cancel}');
    expect(sheet).toContain("cancel: '取消'");
    expect(sheet).toContain("saveChanges: '保存更改'");
    expect(sheet).toContain("title: '读者调研'");
    expect(sheet).toContain("drawerTitle: '项目简报'");
    expect(sheet).toContain('{actions.saveChanges}');
    expect(sheet).toContain('Ask three readers to test the new search filters');
  });

  test('English template actions stay English', () => {
    const html = renderTemplates('en');
    const click = exampleSource('click-to-edit.tsx');
    expect(html).toContain('>Edit<');
    expect(html).toContain('Edit brief');
    expect(html).toContain('Reader research');
    expect(html).toContain('data-table-label="Table"');
    expect(html).not.toContain('编辑简报');
    expect(html).not.toContain('读者调研');
    expect(click).toContain("cancel: 'Cancel'");
    expect(click).toContain("save: 'Save'");
    expect(click).toContain("empty: 'Add a note'");
    expect(exampleSource('sheet-editor.tsx')).toContain(
      "saveChanges: 'Save changes'"
    );
    expect(exampleSource('sheet-editor.tsx')).toContain(
      "drawerTitle: 'Project brief'"
    );
  });
});
