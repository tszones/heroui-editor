import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { editorMessagesFor } from '../site/i18n/editor-messages.ts';
import {
  type AccessibleElement,
  normalizeAccessibleDom,
} from '../src/accessible-lists.ts';
import { BlockGutter } from '../src/block-gutter.tsx';
import { CommentComposer } from '../src/comment-composer.tsx';
import { CommentThreadCard } from '../src/comment-thread-card.tsx';
import { Editor } from '../src/editor.tsx';
import {
  defaultEditorMessages,
  EditorMessagesProvider,
  resolveEditorMessages,
} from '../src/editor-messages.tsx';
import { FindBar } from '../src/find-bar.tsx';
import { EditorSelectionToolbar } from '../src/floating-toolbar.tsx';
import { ImageFields, ImageForm } from '../src/image-dialog.tsx';
import { ImageUnavailable } from '../src/image-unavailable.tsx';
import { LinkInput } from '../src/link-input.tsx';
import { zhCN } from '../src/locales/zh-cn.ts';

function leafKeys(value: unknown, prefix = ''): string[] {
  if (typeof value === 'string') return [prefix];
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value as Record<string, unknown>).flatMap(
    ([key, child]) => leafKeys(child, prefix ? `${prefix}.${key}` : key)
  );
}

function readOverride(value: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((current, key) => {
    if (!current || typeof current !== 'object') return undefined;
    return (current as Record<string, unknown>)[key];
  }, value);
}

const custom = resolveEditorMessages({
  image: {
    insertTitle: '添加图片',
    urlLabel: '图片链接',
    altLabel: '描述',
    altPlaceholder: '描述图片',
    cancel: '关闭',
    insert: '添加',
    couldNotLoad: '图片坏了',
    altCouldNotLoad: '{alt} 图片坏了',
    edit: '改图',
    remove: '删图',
  },
  comments: {
    replyPlaceholder: '回复内容',
    deleteCommentAria: '删除 {author} 的评论',
    goToComment: '跳转到 {quote}',
  },
  link: {
    placeholder: '输入链接',
    label: '链接输入',
    apply: '应用',
    remove: '移除',
    cancel: '取消',
  },
});

const thread = {
  id: 't1',
  quote: 'draft',
  createdAt: '2026-12-16T10:00:00.000Z',
  comments: [
    {
      id: 'c1',
      author: 'Mina',
      content: 'Hello',
      timestamp: '2026-12-16T10:00:00.000Z',
    },
  ],
};

test('Chinese overrides cover every default key and add no unknown keys', () => {
  // English has its emoji names in the emoji: see emoji-names.test.ts.
  const { emojiNames: _names, ...override } = editorMessagesFor('zh-CN') ?? {};
  const defaults = leafKeys(defaultEditorMessages).sort();
  expect(leafKeys(override).sort()).toEqual([...defaults, 'locale'].sort());
  for (const key of defaults) {
    const value = readOverride(override, key);
    expect(typeof value).toBe('string');
    expect(String(value).length).toBeGreaterThan(0);
  }
});

test('resolved messages merge partial overrides without dropping defaults', () => {
  const resolved = resolveEditorMessages({
    find: { noMatches: '没有' },
    image: { couldNotLoad: '加载失败' },
    writing: { blockActionsHint: '块操作' },
  });
  expect(resolved.find.noMatches).toBe('没有');
  expect(resolved.find.findLabel).toBe('Find');
  expect(resolved.image.couldNotLoad).toBe('加载失败');
  expect(resolved.image.editTitle).toBe('Edit image');
  expect(resolved.writing.blockActionsHint).toBe('块操作');
  expect(resolved.writing.blockActions).toBe('Block actions');
});

test('editor SSR renders custom core labels and aria names', () => {
  const html = renderToStaticMarkup(
    <Editor
      comments
      messages={{
        commands: { formatting: '自定义格式' },
        moreFormats: { label: '更多格式' },
        outline: { label: '大纲', menuLabel: '文档大纲' },
        selectionToolbar: { label: '选区格式' },
        table: {
          label: '自定义表格',
          insert: '插入表格',
          actions: '表格操作',
          rows: '行数',
          columns: '列数',
        },
        find: {
          findLabel: '查找',
          findPlaceholder: '查找',
          inDocument: '在文档中查找',
          replaceWith: '替换为',
          replace: '替换',
          replaceAll: '全部替换',
          toggleReplace: '切换替换',
          close: '关闭查找',
          matchCase: '区分大小写',
          previousMatch: '上一个',
          nextMatch: '下一个',
          matchCount: '第 {index} 项，共 {count} 项',
          noMatches: '没有匹配',
        },
      }}
    >
      <EditorSelectionToolbar comments />
      <FindBar text="needle" replace focus={0} close={() => {}} />
    </Editor>
  );
  for (const text of [
    'aria-label="自定义格式"',
    'aria-label="更多格式"',
    'aria-label="大纲"',
    'aria-label="选区格式"',
    'aria-label="插入表格"',
    'data-table-label="自定义表格"',
    'aria-label="在文档中查找"',
    'aria-label="切换替换"',
    'aria-label="区分大小写"',
    'placeholder="查找"',
    'aria-label="关闭查找"',
    'aria-label="替换为"',
  ]) {
    expect(html).toContain(text);
  }
  expect(html).not.toContain('aria-label="More formatting"');
  expect(html).not.toContain('aria-label="Outline"');
  expect(html).not.toContain('aria-label="Selection formatting"');
  expect(html).not.toContain('aria-label="Find in document"');
});

test('image fields follow default and custom messages', () => {
  const fields = renderToStaticMarkup(
    <ImageFields
      src=""
      busy={false}
      onChange={() => {}}
      onFile={() => {}}
      error=""
    />
  );
  expect(fields).toContain('Image URL');
  expect(fields).toContain('Alt text');
  expect(fields).toContain('Describe the image');
  expect(
    renderToStaticMarkup(
      <ImageForm onApply={() => {}} onFile={() => {}} onClose={() => {}} />
    )
  ).toContain('Insert');
  const translated = renderToStaticMarkup(
    <EditorMessagesProvider messages={custom}>
      <ImageFields
        src=""
        busy={false}
        onChange={() => {}}
        onFile={() => {}}
        error=""
      />
      <ImageForm onApply={() => {}} onFile={() => {}} onClose={() => {}} />
    </EditorMessagesProvider>
  );
  expect(translated).toContain('图片链接');
  expect(translated).toContain('描述图片');
  expect(translated).toContain('关闭');
  expect(translated).toContain('添加');
  expect(translated).not.toContain('Image URL');
});

test('comment card, link input and composer follow custom messages', () => {
  const threadHtml = renderToStaticMarkup(
    <CommentThreadCard
      thread={thread}
      active={false}
      labels={custom.comments}
      onJump={() => {}}
      onReply={() => {}}
      onDeleteComment={() => {}}
      onDeleteThread={() => {}}
    />
  );
  expect(threadHtml).toContain('aria-label="跳转到 draft"');
  expect(threadHtml).toContain('aria-label="删除 Mina 的评论"');
  expect(threadHtml).toContain('placeholder="回复内容"');
  expect(threadHtml).not.toMatch(/<button(?![^>]*data-slot="button")/);
  const linkHtml = renderToStaticMarkup(
    <EditorMessagesProvider messages={custom}>
      <LinkInput
        initialUrl={null}
        onApply={() => {}}
        onRemove={() => {}}
        onCancel={() => {}}
      />
    </EditorMessagesProvider>
  );
  expect(linkHtml).toContain('aria-label="链接输入"');
  expect(linkHtml).toContain('placeholder="输入链接"');
  expect(linkHtml).toContain('应用');
  const composerHtml = renderToStaticMarkup(
    <EditorMessagesProvider
      messages={{ comments: { placeholder: '写评论', post: '发布' } }}
    >
      <CommentComposer onSubmit={() => {}} onCancel={() => {}} />
    </EditorMessagesProvider>
  );
  expect(composerHtml).toContain('placeholder="写评论"');
  expect(composerHtml).toContain('发布');
  const unavailableHtml = renderToStaticMarkup(
    <EditorMessagesProvider messages={custom}>
      <ImageUnavailable image={{ src: '/x.png', altText: 'X' }} />
    </EditorMessagesProvider>
  );
  expect(unavailableHtml).toContain('aria-label="X 图片坏了"');
  expect(unavailableHtml).toContain('图片坏了');
});

test('block gutter trigger and tooltip follow the custom hint', () => {
  const html = renderToStaticMarkup(
    <EditorMessagesProvider
      messages={{ writing: { blockActionsHint: '块操作提示' } }}
    >
      <BlockGutter
        hover={{ key: 'k', top: 0, start: 0, width: 28, nested: false }}
        button={{ current: null }}
        isOpen={false}
        onOpen={() => {}}
        onMove={() => {}}
        onLeave={() => {}}
        isDragging={false}
        onPointerDown={() => {}}
      />
    </EditorMessagesProvider>
  );
  expect(html).toContain('aria-label="块操作提示"');
  expect(html).not.toContain('Block actions');
});

test('accessible table wrapper uses the message label', () => {
  const attributes: Record<string, string> = {};
  const wrapper: AccessibleElement = {
    getAttribute: (name) => attributes[name] ?? null,
    setAttribute: (name, value) => {
      attributes[name] = value;
    },
    hasAttribute: (name) => name in attributes,
    removeAttribute: (name) => {
      delete attributes[name];
    },
    querySelector: () => null,
  };
  const root = {
    querySelectorAll: (selector: string) =>
      selector === 'ul, ol' ? [] : [wrapper],
  };
  normalizeAccessibleDom(root, '自定义表格');
  expect(attributes['aria-label']).toBe('自定义表格');
  expect(attributes.role).toBe('region');
  expect(attributes.tabindex).toBe('0');
  expect(attributes['data-scroll-shadow-mode']).toBe('auto');
});

test('the package ships Simplified Chinese, including the empty prompt', () => {
  const html = renderToStaticMarkup(<Editor locale="zh-CN" messages={zhCN} />);
  expect(html).toContain('写点什么，输入“/”可插入块。');
  expect(html).toContain('aria-label="文档"');
  expect(html).toContain('aria-label="加粗"');
  expect(html).not.toMatch(/aria-label="[A-Z][a-z]/);
  const own = renderToStaticMarkup(
    <Editor messages={zhCN} placeholder="" aria-label="评论" />
  );
  expect(own).not.toContain('写点什么');
  expect(own).toContain('aria-label="评论"');
  expect(renderToStaticMarkup(<Editor />)).toContain('Write something. Type');
});
