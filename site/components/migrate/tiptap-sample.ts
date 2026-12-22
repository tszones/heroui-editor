import type { ProseMirrorNode } from 'heroui-editor/migrate';
import type { SampleText } from './samples.ts';

export function tiptapSample(t: SampleText): ProseMirrorNode {
  const words = (text: string) => ({ type: 'text', text });
  const line = (text: string) => ({
    type: 'paragraph',
    content: [words(text)],
  });
  const cell = (type: string, text: string) => ({
    type,
    attrs: { colspan: 1, rowspan: 1, colwidth: [240] },
    content: [line(text)],
  });
  const row = (type: string, ...texts: string[]) => ({
    type: 'tableRow',
    content: texts.map((text) => cell(type, text)),
  });
  const task = (checked: boolean, ...content: ProseMirrorNode[]) => ({
    type: 'taskItem',
    attrs: { checked },
    content,
  });
  return {
    type: 'doc',
    content: [
      { type: 'heading', attrs: { level: 2 }, content: [words(t.title)] },
      {
        type: 'paragraph',
        content: [
          words(t.intro),
          {
            ...words(t.marked),
            marks: [
              { type: 'bold' },
              { type: 'highlight', attrs: { color: 'khaki' } },
            ],
          },
          words(' '),
          { type: 'mention', attrs: { id: '7', label: t.person } },
        ],
      },
      {
        type: 'taskList',
        content: [
          task(true, line(t.done)),
          task(false, line(t.open), {
            type: 'taskList',
            content: [task(false, line(t.nested))],
          }),
        ],
      },
      { type: 'callout', attrs: { type: 'info' }, content: [line(t.tip)] },
      {
        type: 'table',
        content: [
          row('tableHeader', t.name, t.status),
          row('tableCell', t.task, t.state),
        ],
      },
      { type: 'blockMath', attrs: { latex: 'e=mc^2' } },
      { type: 'image', attrs: { src: '/og-image.png', width: 320 } },
      { type: 'poll', attrs: { id: 42 } },
    ],
  };
}
