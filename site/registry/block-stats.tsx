'use client';

import {
  BlockChoice,
  BlockTextButton,
  type BlockToolbarProps,
  type BlockViewProps,
  defineBlock,
  useLocalizedText,
} from 'heroui-editor/extend';
import {
  ArrowDownRight,
  ArrowUpRight,
  Columns3,
  Gauge,
  LayoutGrid,
  Minus,
  Plus,
  Rows3,
} from 'lucide-react';
import type { ReactNode } from 'react';

type Look = 'row' | 'cards' | 'list';
type Trend = 'none' | 'up' | 'down';
interface StatData {
  trend: Trend;
}

const words = {
  add: { en: 'Add number', 'zh-CN': '添加数字' },
  look: { en: 'Look', 'zh-CN': '样式' },
  trend: { en: 'Trend', 'zh-CN': '变化' },
};
const looks = [
  {
    value: 'row',
    label: { en: 'Side by side', 'zh-CN': '并排' },
    icon: Columns3,
  },
  {
    value: 'cards',
    label: { en: 'Cards', 'zh-CN': '卡片' },
    icon: LayoutGrid,
  },
  {
    value: 'list',
    label: { en: 'One per line', 'zh-CN': '每行一个' },
    icon: Rows3,
  },
] as const;
const trends = [
  {
    value: 'none',
    label: { en: 'No arrow', 'zh-CN': '不带箭头' },
    icon: Minus,
  },
  { value: 'up', label: { en: 'Up', 'zh-CN': '上升' }, icon: ArrowUpRight },
  {
    value: 'down',
    label: { en: 'Down', 'zh-CN': '下降' },
    icon: ArrowDownRight,
  },
] as const;

const lookOf = ({ look }: Readonly<Record<string, unknown>>): Look =>
  looks.find(({ value }) => value === look)?.value ?? 'row';

/** The first line of a number is large. The arrow is no judgement, so it is gray. */
const large: Record<Look, string> = {
  row: '[&_h3]:text-3xl! [&_h3]:leading-10!',
  cards: '[&_h3]:text-4xl! [&_h3]:leading-12!',
  list: 'sm:[&_[data-block-content]]:grid sm:[&_[data-block-content]]:grid-cols-[minmax(6rem,1fr)_2fr] sm:[&_[data-block-content]]:items-baseline sm:[&_[data-block-content]]:gap-x-6 sm:[&_h3]:row-span-6 [&_h3]:text-2xl! [&_h3]:leading-9!',
};
const frames: Record<Look, string> = {
  row: 'border-s border-separator ps-4',
  cards: 'rounded-xl bg-surface p-5 shadow-surface',
  list: 'border-b border-separator py-3',
};

function StatLayout({
  look,
  trend,
  name = trend === 'up' ? '↑' : '↓',
  children,
}: {
  look: Look;
  trend: Trend;
  /** What a screen reader says for the arrow. */
  name?: string;
  children?: ReactNode;
}) {
  const Arrow = trend === 'up' ? ArrowUpRight : ArrowDownRight;
  return (
    <div className={`flex h-full items-start gap-2 ${frames[look]}`}>
      <div
        className={`min-w-0 flex-1 text-sm text-muted [&_h3]:my-0 [&_h3]:font-semibold [&_h3]:tracking-tight [&_h3]:text-foreground ${large[look]}`}
      >
        {children}
      </div>
      {trend === 'none' ? (
        // Keeps the columns of a list in line.
        <span className={look === 'list' ? 'size-5 shrink-0' : 'hidden'} />
      ) : (
        <Arrow
          role="img"
          aria-label={name}
          className="mt-2 size-5 shrink-0 text-muted"
        />
      )}
    </div>
  );
}

function StatView({ data, parentData, children }: BlockViewProps<StatData>) {
  const text = useLocalizedText();
  const label = trends.find(({ value }) => value === data.trend)?.label;
  return (
    <StatLayout
      look={lookOf(parentData)}
      trend={data.trend}
      name={label && text(label)}
    >
      {children}
    </StatLayout>
  );
}

function StatsToolbar({
  data,
  update,
  addItem,
}: BlockToolbarProps<{ look: Look }>) {
  return (
    <>
      <BlockChoice
        label={words.look}
        value={data.look}
        options={looks}
        onChange={(look) => update({ look })}
      />
      <BlockTextButton label={words.add} icon={Plus} onPress={addItem} />
    </>
  );
}

const stat = defineBlock<StatData>({
  type: 'stat',
  label: { en: 'Number', 'zh-CN': '数字' },
  icon: Gauge,
  content: 'blocks',
  title: { en: 'Number', 'zh-CN': '数字' },
  placeholder: { en: 'What it counts', 'zh-CN': '这个数字是什么' },
  data: { trend: 'none' },
  isBlank: () => true,
  className: 'relative',
  View: StatView,
  Toolbar: ({ data, update }) => (
    <BlockChoice
      label={words.trend}
      value={data.trend}
      options={trends}
      onChange={(trend) => update({ trend })}
    />
  ),
  toHtml: ({ data, parentData, children }) => (
    <StatLayout look={lookOf(parentData)} trend={data.trend}>
      {children}
    </StatLayout>
  ),
});

const grids: Record<Look, string> = {
  row: 'grid grid-cols-[repeat(auto-fit,minmax(min(8rem,100%),1fr))] gap-x-4 gap-y-6',
  cards: 'grid grid-cols-[repeat(auto-fit,minmax(min(11rem,100%),1fr))] gap-3',
  list: 'border-t border-separator',
};

/** Large numbers, each with a line that says what it counts. */
export const stats = defineBlock<{ look: Look }>({
  type: 'stats',
  label: { en: 'Numbers', 'zh-CN': '数字卡' },
  icon: Gauge,
  keywords: ['stats', 'metrics', 'kpi', '指标', '数据'],
  content: 'items',
  item: stat,
  data: { look: 'row' },
  contentClassName: ({ data }) => grids[lookOf({ ...data })],
  View: ({ children }) => children,
  Toolbar: StatsToolbar,
  toHtml: ({ children }) => children,
});
