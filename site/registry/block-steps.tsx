'use client';

import { Button, Checkbox, ProgressBar } from '@heroui/react';
import {
  BlockChoice,
  type BlockToolbarProps,
  type BlockViewProps,
  defineBlock,
  useLocalizedText,
} from 'heroui-editor/extend';
import { Footprints, ListChecks, ListOrdered, Plus, Rows3 } from 'lucide-react';
import {
  createContext,
  type ReactNode,
  useContext,
  useMemo,
  useState,
} from 'react';

type Look = 'line' | 'divided' | 'check';
interface StepsData {
  look: Look;
}
interface StepData {
  isDone: boolean;
}

const words = {
  add: { en: 'Add step', 'zh-CN': '添加一步' },
  done: { en: 'Step {n} done', 'zh-CN': '第 {n} 步已完成' },
  look: { en: 'Look', 'zh-CN': '款式' },
  progress: { en: 'Progress', 'zh-CN': '进度' },
};
const looks = [
  {
    value: 'line',
    label: { en: 'Connected', 'zh-CN': '连线' },
    icon: ListOrdered,
  },
  {
    value: 'divided',
    label: { en: 'Large numbers', 'zh-CN': '大号数字' },
    icon: Rows3,
  },
  {
    value: 'check',
    label: { en: 'To tick off', 'zh-CN': '逐步打勾' },
    icon: ListChecks,
  },
] as const;

/** What a reader ticked. It starts over on the next visit, unless you save it. */
const Ticks = createContext<{
  ticked: Readonly<Record<number, boolean>>;
  tick: (index: number, isDone: boolean) => void;
} | null>(null);

/** The same markup for the editor, the reader and exported HTML. */
function StepLayout({
  look,
  index,
  count,
  isDone,
  box,
  children,
}: {
  look: Look;
  index: number;
  count: number;
  isDone: boolean;
  box?: ReactNode;
  children?: ReactNode;
}) {
  if (look === 'divided')
    return (
      <div
        className={`flex flex-col gap-x-6 gap-y-1 border-t border-separator py-5 sm:flex-row ${index === count - 1 ? 'border-b' : ''}`}
      >
        <span className="w-12 shrink-0 text-3xl leading-8 font-light text-muted tabular-nums">
          {String(index + 1).padStart(2, '0')}
        </span>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    );
  if (look === 'check')
    return (
      <div
        className={`mb-2 flex gap-3 rounded-xl border border-separator p-4 ${isDone ? 'bg-surface-secondary' : 'bg-surface'}`}
      >
        <span className="flex h-7 shrink-0 items-center">
          {box ?? (isDone ? '☑' : '☐')}
        </span>
        <div className={`min-w-0 flex-1 ${isDone ? 'text-muted' : ''}`}>
          {children}
        </div>
      </div>
    );
  return (
    <div className="flex gap-5">
      <div className="flex shrink-0 flex-col items-center">
        <span className="flex size-7 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent-soft-foreground tabular-nums">
          {index + 1}
        </span>
        {index < count - 1 ? (
          <span className="mt-1 w-px flex-1 bg-separator" />
        ) : null}
      </div>
      <div className="min-w-0 flex-1 pb-6">{children}</div>
    </div>
  );
}

const lookOf = ({ look }: Readonly<Record<string, unknown>>): Look =>
  looks.find(({ value }) => value === look)?.value ?? 'line';

function StepView(props: BlockViewProps<StepData>) {
  const { data, update, index, count, parentData, isEditable } = props;
  const text = useLocalizedText();
  const ticks = useContext(Ticks);
  const isDone = ticks?.ticked[index] ?? data.isDone;
  const setDone = (next: boolean) =>
    isEditable ? update({ isDone: next }) : ticks?.tick(index, next);
  return (
    <StepLayout
      look={lookOf(parentData)}
      index={index}
      count={count}
      isDone={isDone}
      box={
        <Checkbox
          variant="secondary"
          aria-label={text(words.done).replace('{n}', String(index + 1))}
          isSelected={isDone}
          onChange={setDone}
          className="pointer-coarse:-m-3 pointer-coarse:p-3"
        >
          <Checkbox.Content>
            <Checkbox.Control className="border border-border">
              <Checkbox.Indicator />
            </Checkbox.Control>
          </Checkbox.Content>
        </Checkbox>
      }
    >
      {props.children}
    </StepLayout>
  );
}

function TickedSteps({ count, children }: BlockViewProps<StepsData>) {
  const text = useLocalizedText();
  const [ticked, setTicked] = useState<Record<number, boolean>>({});
  const value = useMemo(
    () => ({
      ticked,
      tick: (index: number, isDone: boolean) =>
        setTicked((current) => ({ ...current, [index]: isDone })),
    }),
    [ticked]
  );
  const done = Object.values(ticked).filter(Boolean).length;
  return (
    <Ticks value={value}>
      <ProgressBar
        aria-label={text(words.progress)}
        value={done}
        maxValue={count}
        valueLabel={`${done} / ${count}`}
        className="mb-3"
      >
        <ProgressBar.Output className="text-sm text-muted tabular-nums" />
        <ProgressBar.Track>
          <ProgressBar.Fill />
        </ProgressBar.Track>
      </ProgressBar>
      {children}
    </Ticks>
  );
}

function StepsView(props: BlockViewProps<StepsData>) {
  if (props.data.look === 'check' && !props.isEditable)
    return <TickedSteps {...props} />;
  return <div>{props.children}</div>;
}

function StepsToolbar({ data, update, addItem }: BlockToolbarProps<StepsData>) {
  const text = useLocalizedText();
  return (
    <>
      <BlockChoice
        label={words.look}
        value={data.look}
        options={looks}
        onChange={(look) => update({ look })}
      />
      <Button
        size="sm"
        variant="ghost"
        onPress={addItem}
        className="pointer-coarse:min-h-11"
      >
        <Plus aria-hidden="true" className="size-4" />
        {text(words.add)}
      </Button>
    </>
  );
}

const step = defineBlock<StepData>({
  type: 'step',
  label: { en: 'Step', 'zh-CN': '步骤' },
  icon: Footprints,
  content: 'blocks',
  title: { en: 'What to do', 'zh-CN': '这一步做什么' },
  placeholder: { en: 'How to do it', 'zh-CN': '具体怎么做' },
  data: { isDone: false },
  className: 'relative',
  View: StepView,
  toHtml: ({ data, parentData, ...props }) => (
    <StepLayout {...props} look={lookOf(parentData)} isDone={data.isDone} />
  ),
});

/** Numbered steps. Each has a title and any blocks below it. */
export const steps = defineBlock<StepsData>({
  type: 'steps',
  label: { en: 'Steps', 'zh-CN': '步骤' },
  icon: Footprints,
  keywords: ['guide', 'how to', '教程', '流程'],
  content: 'items',
  item: step,
  data: { look: 'line' },
  View: StepsView,
  Toolbar: StepsToolbar,
  toHtml: ({ children }) => children,
});
