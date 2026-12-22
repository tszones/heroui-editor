import type { BlockNoteBlock } from 'heroui-editor/migrate';
import type { SampleText } from './samples.ts';

export function blocknoteSample(t: SampleText): BlockNoteBlock[] {
  const words = (text: string, styles = {}) => ({ type: 'text', text, styles });
  const task = (text: string, checked: boolean) => ({
    type: 'checkListItem',
    props: { checked },
    content: [words(text)],
  });
  const row = (...texts: string[]) => ({
    cells: texts.map((text) => [words(text)]),
  });
  return [
    { type: 'heading', props: { level: 2 }, content: [words(t.title)] },
    {
      type: 'paragraph',
      content: [
        words(t.intro),
        words(t.marked, { bold: true, backgroundColor: 'yellow' }),
        words(' '),
        { type: 'mention', props: { user: t.person } },
      ],
    },
    task(t.done, true),
    { ...task(t.open, false), children: [task(t.nested, false)] },
    { type: 'alert', props: { type: 'warning' }, content: [words(t.tip)] },
    {
      type: 'table',
      content: {
        type: 'tableContent',
        columnWidths: [240, 240],
        headerRows: 1,
        rows: [row(t.name, t.status), row(t.task, t.state)],
      },
    },
    {
      type: 'image',
      props: { url: '/og-image.png', caption: t.title, previewWidth: 320 },
    },
    { type: 'poll', props: { question: 42 } },
  ];
}
