'use client';

import { Button } from '@heroui/react';
import {
  BlockChoice,
  BlockGrid,
  type BlockViewProps,
  defineBlock,
  useLocalizedText,
} from 'heroui-editor/extend';
import { ChartColumn, ChartLine, ChartPie, Table2 } from 'lucide-react';
import { useState } from 'react';
import { Chart, type ChartData, cellsOf } from './chart-drawing';

const words = {
  data: { en: 'Data', 'zh-CN': '数据' },
  kind: { en: 'Kind of chart', 'zh-CN': '图表类型' },
};
const kinds = [
  { value: 'bar', label: { en: 'Bars', 'zh-CN': '柱状' }, icon: ChartColumn },
  { value: 'line', label: { en: 'Lines', 'zh-CN': '折线' }, icon: ChartLine },
  { value: 'pie', label: { en: 'Shares', 'zh-CN': '占比' }, icon: ChartPie },
] as const;

function ChartView(props: BlockViewProps<ChartData>) {
  const { data, update, isEditable } = props;
  const text = useLocalizedText();
  const [isOpen, setOpen] = useState(data.cells === start);
  return (
    <div className="rounded-xl bg-surface p-5 text-surface-foreground shadow-surface">
      <Chart {...props} />
      {isEditable ? (
        <div className="mt-3 flex flex-col items-start gap-2">
          <Button
            size="sm"
            variant="ghost"
            aria-expanded={isOpen}
            onPress={() => setOpen(!isOpen)}
            className="-ms-2 text-muted pointer-coarse:min-h-11"
          >
            <Table2 aria-hidden="true" className="size-4" />
            {text(words.data)}
          </Button>
          {isOpen ? (
            <BlockGrid
              label={words.data}
              cells={cellsOf(data)}
              onChange={(cells) => update({ cells })}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

const start = [
  ['', '1'],
  ['A', '4'],
  ['B', '7'],
  ['C', '5'],
];

/** A chart whose numbers are in a small table below it. */
export const chart = defineBlock<ChartData>({
  type: 'chart',
  label: { en: 'Chart', 'zh-CN': '图表' },
  icon: ChartColumn,
  keywords: ['graph', 'bar', 'line', 'pie', '柱状图', '折线图', '饼图'],
  content: 'text',
  placeholder: { en: 'What the chart shows', 'zh-CN': '这张图说明什么' },
  data: { kind: 'bar', cells: start },
  View: ChartView,
  Toolbar: ({ data, update }) => (
    <BlockChoice
      label={words.kind}
      value={data.kind}
      options={kinds}
      onChange={(kind) => update({ kind })}
    />
  ),
  toHtml: Chart,
  toText: (data) =>
    cellsOf(data)
      .map((row) => row.join('\t'))
      .join('\n'),
  toMarkdown: (data, text) => {
    const [names, ...rows] = cellsOf(data).map((row) =>
      row.map((cell) => cell.replace(/\|/g, '\\|').replace(/\s+/g, ' '))
    );
    if (!names?.length) return text;
    const lines = [names, names.map(() => '---'), ...rows];
    return `${text}\n\n${lines.map((row) => `| ${row.join(' | ')} |`).join('\n')}`;
  },
});
