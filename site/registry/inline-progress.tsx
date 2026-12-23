'use client';

import { Button, Slider } from '@heroui/react';
import {
  defineInline,
  type InlineControlProps,
  type InlinePanelProps,
  type InlineViewProps,
  localizedText,
} from 'heroui-editor/extend';
import { ChartNoAxesColumn, CircleGauge, Minus } from 'lucide-react';
import { useState } from 'react';
import { PanelEnd } from './inline-panel';

type Look = 'bar' | 'ring' | 'steps';

interface ProgressData {
  /** From 0 to 100. */
  value: number;
  look: Look;
}

const words = {
  progress: { en: 'Progress', 'zh-CN': '进度' },
};
const looks = [
  { value: 'bar', label: { en: 'Bar', 'zh-CN': '横条' }, icon: Minus },
  { value: 'ring', label: { en: 'Ring', 'zh-CN': '圆环' }, icon: CircleGauge },
  {
    value: 'steps',
    label: { en: 'Five steps', 'zh-CN': '五格' },
    icon: ChartNoAxesColumn,
  },
] as const;

const percent = (value: number) =>
  Math.round(Math.min(100, Math.max(0, value)) || 0);
const fill = (value: number) => (value === 100 ? 'bg-success' : 'bg-accent');

const arc = { cx: 8, cy: 8, r: 6, fill: 'none', strokeWidth: 3 };

function Ring({ value }: { value: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="me-1 inline size-[1em] -rotate-90 align-[-0.125em]"
    >
      <circle {...arc} className="stroke-default" />
      {value > 0 ? (
        <circle
          {...arc}
          pathLength="100"
          strokeDasharray={`${value} 100`}
          className={value === 100 ? 'stroke-success' : 'stroke-accent'}
        />
      ) : null}
    </svg>
  );
}

const cells = [20, 40, 60, 80, 100];
const cellClass = (value: number, end: number) =>
  `h-2.5 w-3 rounded-xs ${value >= end - 10 ? fill(value) : 'bg-default'}`;

function ProgressView({ data }: InlineViewProps<ProgressData>) {
  const value = percent(data.value);
  return (
    <span className="whitespace-nowrap tabular-nums">
      {data.look === 'ring' ? <Ring value={value} /> : null}
      {data.look === 'bar' ? (
        <span className="me-1.5 inline-block h-1.5 w-20 overflow-hidden rounded-full bg-default align-[0.2em]">
          <span
            className="block h-full rounded-full bg-accent"
            style={{ width: `${value}%` }}
          />
        </span>
      ) : null}
      {data.look === 'steps' ? (
        <span className="me-1.5 inline-flex gap-0.5">
          {cells.map((end) => (
            <span key={end} className={cellClass(value, end)} />
          ))}
        </span>
      ) : null}
      {value}%
    </span>
  );
}

function ValueSlider({
  data,
  lang,
  update,
  className,
  onDrag,
}: Pick<InlineControlProps<ProgressData>, 'data' | 'lang' | 'update'> & {
  className: string;
  onDrag?: (value: number | null) => void;
}) {
  const [drag, setDrag] = useState<number | null>(null);
  const move = (value: number | null) => {
    setDrag(value);
    onDrag?.(value);
  };
  return (
    <Slider
      aria-label={localizedText(words.progress, lang)}
      className={className}
      minValue={0}
      maxValue={100}
      step={5}
      value={drag ?? percent(data.value)}
      onChange={(value) => move(Number(value))}
      // The whole drag is one step to undo.
      onChangeEnd={(value) => {
        move(null);
        update({ value: Number(value) });
      }}
    >
      <Slider.Track>
        <Slider.Fill />
        <Slider.Thumb />
      </Slider.Track>
    </Slider>
  );
}

/** Drag the bar, or press a step. The number opens the rest. */
function ProgressControl(props: InlineControlProps<ProgressData>) {
  const { data, lang, update, open } = props;
  const [drag, setDrag] = useState<number | null>(null);
  const value = percent(data.value);
  const name = localizedText(words.progress, lang);
  const number = (
    <Button
      size="sm"
      variant="ghost"
      aria-label={`${name}: ${value}%`}
      excludeFromTabOrder
      className="relative h-auto min-h-0 min-w-0 rounded-md p-0 align-baseline font-[inherit] text-inherit tabular-nums [font-size:inherit] [font-weight:inherit] [line-height:inherit] hover:bg-transparent hover:underline pointer-coarse:after:absolute pointer-coarse:after:-inset-2.5"
      onPress={open}
    >
      <span data-slot="link-icon">
        {data.look === 'ring' ? <Ring value={value} /> : null}
        {drag ?? value}%
      </span>
    </Button>
  );
  if (data.look === 'ring') return number;
  return (
    <span className="whitespace-nowrap">
      {data.look === 'bar' ? (
        <ValueSlider
          data={data}
          lang={lang}
          update={update}
          className="me-1.5 relative -top-[0.15em] inline-grid w-24 align-middle [&_[data-slot=slider-thumb]]:size-3.5 [&_[data-slot=slider-track]]:h-2"
          onDrag={setDrag}
        />
      ) : (
        <span className="me-1.5 inline-flex align-middle">
          {cells.map((end) => (
            <Button
              key={end}
              size="sm"
              variant="ghost"
              aria-label={`${name}: ${end}%`}
              excludeFromTabOrder
              className="h-auto min-h-0 min-w-0 rounded-none px-px py-1.5 hover:bg-transparent hover:opacity-70"
              // Pressing the last filled one again takes it back.
              onPress={() => update({ value: value === end ? end - 20 : end })}
            >
              <span className={cellClass(value, end)} />
            </Button>
          ))}
        </span>
      )}
      {number}
    </span>
  );
}

function ProgressPanel(props: InlinePanelProps<ProgressData>) {
  const { data, lang, update, remove, close } = props;
  return (
    <div className="flex w-64 max-w-full flex-col pointer-coarse:w-72 gap-3 p-1">
      <ValueSlider
        data={data}
        lang={lang}
        update={update}
        className="w-full px-1 pt-2"
      />
      <div className="flex gap-1">
        {[0, 25, 50, 75, 100].map((value) => (
          <Button
            key={value}
            size="sm"
            variant="tertiary"
            className="min-w-0 flex-1 px-0 tabular-nums"
            onPress={() => {
              update({ value });
              close();
            }}
          >
            {value}%
          </Button>
        ))}
      </div>
      <PanelEnd
        look={data.look}
        looks={looks}
        lang={lang}
        onChange={(look) => update({ look })}
        onRemove={remove}
      />
    </div>
  );
}

/** How far something is, in a sentence. Drag it or press the number. */
export const progress = defineInline<ProgressData>({
  type: 'progress',
  label: words.progress,
  icon: CircleGauge,
  keywords: ['progress', 'percent', '%', '进度', '百分比'],
  data: { value: 0, look: 'bar' },
  toText: ({ value }) => `${percent(value)}%`,
  fromText: (text) => {
    const found = /^(\d{1,3})%$/.exec(text);
    return found ? { value: percent(Number(found[1])) } : null;
  },
  View: ProgressView,
  Control: ProgressControl,
  Panel: ProgressPanel,
});
