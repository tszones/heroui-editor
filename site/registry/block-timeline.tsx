'use client';

import { Button } from '@heroui/react';
import {
  BlockChoice,
  type BlockToolbarProps,
  type BlockViewProps,
  defineBlock,
  useLocalizedText,
} from 'heroui-editor/extend';
import {
  GitCommitVertical,
  History,
  MoveHorizontal,
  PanelLeft,
  Plus,
} from 'lucide-react';
import type { ReactNode } from 'react';

type Look = 'line' | 'side' | 'across';
interface TimelineData {
  look: Look;
}
interface MomentData {
  date: string;
}

const words = {
  add: { en: 'Add date', 'zh-CN': '添加一条' },
  date: { en: 'Date', 'zh-CN': '日期' },
  look: { en: 'Look', 'zh-CN': '款式' },
};
const looks = [
  {
    value: 'line',
    label: { en: 'Line', 'zh-CN': '竖线' },
    icon: GitCommitVertical,
  },
  {
    value: 'side',
    label: { en: 'Dates on the side', 'zh-CN': '日期在左侧' },
    icon: PanelLeft,
  },
  {
    value: 'across',
    label: { en: 'Sideways', 'zh-CN': '横向滑动' },
    icon: MoveHorizontal,
  },
] as const;

const lookOf = ({ look }: Readonly<Record<string, unknown>>): Look =>
  looks.find(({ value }) => value === look)?.value ?? 'line';

function MomentLayout({
  look,
  isLast,
  date,
  children,
}: {
  look: Look;
  isLast: boolean;
  date: ReactNode;
  children: ReactNode;
}) {
  if (look === 'side')
    return (
      <div className="grid gap-x-8 gap-y-2 pb-10 sm:grid-cols-[8rem_minmax(0,1fr)]">
        <div className="self-start sm:sticky sm:top-4">{date}</div>
        <div className="min-w-0 sm:border-s sm:border-separator sm:ps-8">
          {children}
        </div>
      </div>
    );
  if (look === 'across')
    return (
      <div className="flex h-full flex-col">
        {date}
        <div className="my-3 flex items-center" aria-hidden="true">
          <span className="size-2.5 shrink-0 rounded-full bg-accent" />
          <span className={`h-px flex-1 ${isLast ? '' : 'bg-separator'}`} />
        </div>
        <div className="min-w-0 pe-6">{children}</div>
      </div>
    );
  return (
    <div className="flex gap-4">
      <div
        className="flex shrink-0 flex-col items-center pt-2"
        aria-hidden="true"
      >
        <span className="size-2.5 rounded-full bg-accent" />
        <span
          className={`mt-1 -mb-1 w-px flex-1 ${isLast ? '' : 'bg-separator'}`}
        />
      </div>
      <div className="min-w-0 flex-1 pb-7">
        {date}
        <div className="mt-1">{children}</div>
      </div>
    </div>
  );
}

const dateClass = 'min-h-5 text-sm font-medium text-muted tabular-nums';

/** Any wording: `2026-03`, `Q3`, `Monday`. Enter goes on to the title. */
function DateField({ data, update }: BlockViewProps<MomentData>) {
  const text = useLocalizedText();
  return (
    <input
      aria-label={text(words.date)}
      placeholder={text(words.date)}
      value={data.date}
      onChange={({ target }) => update({ date: target.value })}
      className={`${dateClass} block w-full min-w-0 rounded-sm bg-transparent outline-none placeholder:text-muted focus-visible:text-foreground pointer-coarse:min-h-11`}
    />
  );
}

function MomentView(props: BlockViewProps<MomentData>) {
  const { data, index, count, parentData, isEditable } = props;
  return (
    <MomentLayout
      look={lookOf(parentData)}
      isLast={index === count - 1}
      date={
        isEditable ? (
          <DateField {...props} />
        ) : (
          <p className={dateClass}>{data.date}</p>
        )
      }
    >
      {props.children}
    </MomentLayout>
  );
}

function TimelineToolbar(props: BlockToolbarProps<TimelineData>) {
  const text = useLocalizedText();
  return (
    <>
      <BlockChoice
        label={words.look}
        value={props.data.look}
        options={looks}
        onChange={(look) => props.update({ look })}
      />
      <Button
        size="sm"
        variant="ghost"
        onPress={props.addItem}
        className="pointer-coarse:min-h-11"
      >
        <Plus aria-hidden="true" className="size-4" />
        {text(words.add)}
      </Button>
    </>
  );
}

const moment = defineBlock<MomentData>({
  type: 'moment',
  label: { en: 'Date', 'zh-CN': '时间点' },
  icon: History,
  content: 'blocks',
  title: { en: 'What happened', 'zh-CN': '发生了什么' },
  placeholder: { en: 'Details', 'zh-CN': '补充说明' },
  data: { date: '' },
  className: 'relative',
  View: MomentView,
  toText: ({ date }) => date,
  toHtml: ({ data, index, count, parentData, children }) => (
    <MomentLayout
      look={lookOf(parentData)}
      isLast={index === count - 1}
      date={<p className={dateClass}>{data.date}</p>}
    >
      {children}
    </MomentLayout>
  ),
});

/** Dates with a title and any blocks: a history, a changelog, a plan. */
export const timeline = defineBlock<TimelineData>({
  type: 'timeline',
  label: { en: 'Timeline', 'zh-CN': '时间线' },
  icon: History,
  keywords: ['changelog', 'history', 'roadmap', '更新记录', '历程'],
  content: 'items',
  item: moment,
  data: { look: 'line' },
  contentClassName: ({ data }) =>
    data.look === 'across'
      ? 'grid auto-cols-[minmax(14rem,1fr)] grid-flow-col overflow-x-auto overscroll-x-contain pb-3 [scrollbar-width:thin]'
      : undefined,
  View: ({ children }) => children,
  Toolbar: TimelineToolbar,
  toHtml: ({ children }) => children,
});
