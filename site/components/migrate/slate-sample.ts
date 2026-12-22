import type { SlateElement, SlateNode } from 'heroui-editor/migrate';
import type { SampleText } from './samples.ts';

const node = (
  type: string,
  content: string | SlateNode[] = '',
  props: Record<string, unknown> = {}
): SlateElement => ({
  type,
  ...props,
  children: typeof content === 'string' ? [{ text: content }] : content,
});

export function slateSample(t: SampleText): SlateElement[] {
  const task = (text: string, checked: boolean, indent = 1) =>
    node('p', text, { indent, listStyleType: 'todo', checked });
  const row = (type: string, ...texts: string[]) =>
    node(
      'tr',
      texts.map((text) => node(type, [node('p', text)]))
    );
  return [
    node('h2', t.title),
    node('p', [
      { text: t.intro },
      { text: t.marked, bold: true, backgroundColor: 'khaki' },
      { text: ' ' },
      node('mention', '', { value: t.person }),
      { text: '' },
    ]),
    task(t.done, true),
    task(t.open, false),
    task(t.nested, false, 2),
    node('callout', t.tip, { icon: '💡' }),
    node('table', [row('th', t.name, t.status), row('td', t.task, t.state)], {
      colSizes: [240, 240],
    }),
    node('equation', '', { texExpression: 'e=mc^2' }),
    node('img', '', {
      url: '/og-image.png',
      width: 320,
      caption: [{ text: t.title }],
    }),
    node('poll', '', { question: 42 }),
  ];
}
