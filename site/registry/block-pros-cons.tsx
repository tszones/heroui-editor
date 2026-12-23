'use client';

import {
  BlockChoice,
  BlockTextButton,
  type BlockToolbarProps,
  defineBlock,
} from 'heroui-editor/extend';
import {
  Columns2,
  Dot,
  Minus,
  Plus,
  Rows2,
  Scale,
  SquareStack,
} from 'lucide-react';
import type { ReactNode } from 'react';

type Look = 'columns' | 'cards' | 'rows';
type Tone = 'good' | 'bad' | 'plain';

const words = {
  add: { en: 'Add side', 'zh-CN': '添加一栏' },
  look: { en: 'Look', 'zh-CN': '样式' },
  tone: { en: 'Marks', 'zh-CN': '标记' },
};
const looks = [
  {
    value: 'columns',
    label: { en: 'Two columns', 'zh-CN': '左右两栏' },
    icon: Columns2,
  },
  {
    value: 'cards',
    label: { en: 'Colored cards', 'zh-CN': '有底色的卡片' },
    icon: SquareStack,
  },
  {
    value: 'rows',
    label: { en: 'One below the other', 'zh-CN': '上下两行' },
    icon: Rows2,
  },
] as const;
const tones = [
  { value: 'good', label: { en: 'Plus', 'zh-CN': '加号' }, icon: Plus },
  { value: 'bad', label: { en: 'Minus', 'zh-CN': '减号' }, icon: Minus },
  { value: 'plain', label: { en: 'Dot', 'zh-CN': '圆点' }, icon: Dot },
] as const;

type Fields = Readonly<Record<string, unknown>>;
const lookOf = ({ look }: Fields): Look =>
  looks.find(({ value }) => value === look)?.value ?? 'columns';
const toneOf = ({ tone }: Fields): Tone =>
  tones.find(({ value }) => value === tone)?.value ?? 'plain';

const frames: Record<Look, string> = {
  columns: 'h-full',
  cards: 'h-full rounded-xl p-5',
  rows: 'border-t border-separator py-4',
};
const fills: Record<Tone, string> = {
  good: 'bg-success/10',
  bad: 'bg-danger/10',
  plain: 'bg-default',
};
/** Every line below the title is one point, with a mark in front of it. */
const points =
  '[&>p]:relative [&>p]:my-1.5 [&>p]:ps-6 [&>p]:before:absolute [&>p]:before:start-0 [&>p]:before:font-semibold';
const marks: Record<Tone, string> = {
  good: "[&>p]:before:text-success [&>p]:before:content-['+']",
  bad: "[&>p]:before:text-danger-soft-foreground [&>p]:before:content-['−']",
  plain: "[&>p]:before:text-muted [&>p]:before:content-['•']",
};
/** The title is next to the points, not above them. */
const beside =
  'sm:grid sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-x-6 sm:[&>*]:col-start-2 sm:[&>h3]:col-start-1 sm:[&>h3]:row-span-12 sm:[&>h3]:mt-1.5!';

function Side({
  data,
  parentData,
  isEditable,
  children,
}: {
  data: { tone: Tone };
  parentData: Fields;
  isEditable?: boolean;
  children?: ReactNode;
}) {
  const look = lookOf(parentData);
  const fill = look === 'cards' ? fills[toneOf(data)] : '';
  // Readers see no mark in front of a point that was never written.
  const empty = isEditable ? '' : '[&_p:has(>br:only-child)]:hidden';
  return <div className={`${frames[look]} ${fill} ${empty}`}>{children}</div>;
}

const side = defineBlock<{ tone: Tone }>({
  type: 'pros-cons-side',
  label: { en: 'Side', 'zh-CN': '一栏' },
  icon: Scale,
  content: 'blocks',
  title: { en: 'Heading', 'zh-CN': '标题' },
  placeholder: { en: 'One point per line', 'zh-CN': '一行写一条' },
  data: { tone: 'good' },
  isBlank: () => true,
  className: 'relative min-w-0',
  contentClassName: ({ data, parentData }) =>
    `[&>h3]:mt-0! [&>h3]:mb-1! [&>h3]:text-base! ${points} ${marks[toneOf({ ...data })]} ${lookOf(parentData) === 'rows' ? beside : ''}`,
  View: Side,
  Toolbar: ({ data, update }) => (
    <BlockChoice
      label={words.tone}
      value={data.tone}
      options={tones}
      onChange={(tone) => update({ tone })}
    />
  ),
  toHtml: Side,
});

function ProsConsToolbar(props: BlockToolbarProps<{ look: Look }>) {
  const { data, update, count, addItem } = props;
  return (
    <>
      <BlockChoice
        label={words.look}
        value={data.look}
        options={looks}
        onChange={(look) => update({ look })}
      />
      {count < 2 ? (
        <BlockTextButton label={words.add} icon={Plus} onPress={addItem} />
      ) : null}
    </>
  );
}

const grids: Record<Look, string> = {
  columns: 'grid gap-x-10 gap-y-6 sm:grid-cols-2',
  cards: 'grid gap-3 sm:grid-cols-2',
  rows: 'border-b border-separator',
};

/** What speaks for something and what against it, one point per line. */
export const prosCons = defineBlock<{ look: Look }>({
  type: 'pros-cons',
  label: { en: 'Pros and cons', 'zh-CN': '优缺点' },
  icon: Scale,
  keywords: ['compare', 'versus', 'advantages', '对比', '利弊'],
  content: 'items',
  item: side,
  start: [
    { text: { en: 'Pros', 'zh-CN': '优点' }, data: { tone: 'good' } },
    { text: { en: 'Cons', 'zh-CN': '缺点' }, data: { tone: 'bad' } },
  ],
  max: 2,
  data: { look: 'columns' },
  contentClassName: ({ data }) => grids[lookOf({ ...data })],
  View: ({ children }) => children,
  Toolbar: ProsConsToolbar,
  toHtml: ({ children }) => children,
});
