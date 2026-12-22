import type { EditorJsDocument } from 'heroui-editor/migrate';
import type { SampleText } from './samples.ts';

export function editorjsSample(t: SampleText): EditorJsDocument {
  const task = (content: string, checked: boolean, items: unknown[] = []) => ({
    content,
    meta: { checked },
    items,
  });
  return {
    time: 1766361600000,
    version: '2.31.0',
    blocks: [
      { type: 'header', data: { text: t.title, level: 2 } },
      {
        type: 'paragraph',
        data: {
          text: `${t.intro}<mark class="cdx-marker"><b>${t.marked}</b></mark>`,
        },
      },
      {
        type: 'list',
        data: {
          style: 'checklist',
          items: [
            task(t.done, true),
            task(t.open, false, [task(t.nested, false)]),
          ],
        },
      },
      { type: 'warning', data: { title: '', message: t.tip } },
      {
        type: 'table',
        data: {
          withHeadings: true,
          content: [
            [t.name, t.status],
            [t.task, t.state],
          ],
        },
      },
      {
        type: 'image',
        data: {
          file: { url: '/og-image.png' },
          caption: t.title,
          withBorder: true,
        },
      },
      { type: 'poll', data: { id: 42 } },
    ],
  };
}
