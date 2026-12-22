import type { QuillOp } from 'heroui-editor/migrate';
import type { Locale } from '../../i18n/config.ts';

type SampleText = Record<
  | 'title'
  | 'intro'
  | 'marked'
  | 'done'
  | 'open'
  | 'nested'
  | 'name'
  | 'status'
  | 'task'
  | 'state'
  | 'person',
  string
>;

const copy: Record<Locale, SampleText> = {
  en: {
    title: 'Launch notes',
    intro: 'Saved by Quill, with ',
    marked: 'marked text',
    done: 'Write the copy',
    open: 'Check the links',
    nested: 'Pricing page',
    name: 'Task',
    status: 'Status',
    task: 'Screenshots',
    state: 'In review',
    person: 'Ada',
  },
  'zh-CN': {
    title: '发布笔记',
    intro: '这份文档由 Quill 保存，带有',
    marked: '标记文字',
    done: '写好文案',
    open: '检查链接',
    nested: '价格页',
    name: '任务',
    status: '状态',
    task: '截图',
    state: '审核中',
    person: '小林',
  },
};

function quillSample(t: SampleText): { ops: QuillOp[] } {
  return {
    ops: [
      { insert: t.title },
      { insert: '\n', attributes: { header: 2 } },
      { insert: t.intro },
      { insert: t.marked, attributes: { bold: true, background: 'khaki' } },
      { insert: ' ' },
      { insert: { mention: { id: '7', value: t.person } } },
      { insert: '\n' + t.done },
      { insert: '\n', attributes: { list: 'checked' } },
      { insert: t.open },
      { insert: '\n', attributes: { list: 'unchecked' } },
      { insert: t.nested },
      { insert: '\n', attributes: { list: 'unchecked', indent: 1 } },
      { insert: t.name },
      { insert: '\n', attributes: { table: 'row-1' } },
      { insert: t.status },
      { insert: '\n', attributes: { table: 'row-1' } },
      { insert: t.task },
      { insert: '\n', attributes: { table: 'row-2' } },
      { insert: t.state },
      { insert: '\n', attributes: { table: 'row-2' } },
      { insert: { formula: 'e=mc^2' } },
      { insert: '\n', attributes: { align: 'center' } },
      { insert: { image: '/og-image.png' }, attributes: { width: '320' } },
      { insert: '\n' },
      { insert: { poll: { id: 42 } } },
      { insert: '\n' },
    ],
  };
}

export function migrationSample(locale: Locale) {
  return JSON.stringify(quillSample(copy[locale]), null, 2);
}
