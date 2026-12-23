'use client';

import { Button, ToggleButton, ToggleButtonGroup } from '@heroui/react';
import {
  defineInline,
  type InlineControlProps,
  type InlinePanelProps,
  type InlineViewProps,
  localizedText,
} from 'heroui-editor/extend';
import { Angry, Frown, Hash, Laugh, Meh, Smile, Star } from 'lucide-react';
import { PanelEnd } from './inline-panel';

type Look = 'stars' | 'number' | 'face';

interface RatingData {
  /** From 1 to 5, or 0 before anybody has rated. */
  value: number;
  look: Look;
}

const words = {
  rating: { en: 'Rating', 'zh-CN': '评分' },
};
const looks = [
  { value: 'stars', label: { en: 'Stars', 'zh-CN': '星星' }, icon: Star },
  { value: 'number', label: { en: 'Number', 'zh-CN': '数字' }, icon: Hash },
  { value: 'face', label: { en: 'Face', 'zh-CN': '表情' }, icon: Smile },
] as const;
const points = [1, 2, 3, 4, 5];
const faces = [Angry, Frown, Meh, Smile, Laugh];
const inks = [
  'text-danger-soft-foreground',
  'text-warning-soft-foreground',
  'text-muted',
  'text-success-soft-foreground',
  'text-success-soft-foreground',
];

const rated = (value: number) =>
  Math.round(Math.min(5, Math.max(0, value)) || 0);
const starClass = (isOn: boolean) =>
  isOn ? 'fill-current text-warning' : 'text-muted';
const outOfFive = (value: number) => `${value || '–'}/5`;
const pointName = (value: number, lang: string) =>
  lang.startsWith('zh') ? `${value} 分，满分 5 分` : `${value} out of 5`;

function RatingView({ data }: InlineViewProps<RatingData>) {
  const value = rated(data.value);
  if (data.look === 'number')
    return (
      <span className="whitespace-nowrap tabular-nums">
        <Star
          aria-hidden="true"
          className={`me-1 inline size-[0.95em] align-[-0.1em] ${starClass(value > 0)}`}
        />
        {outOfFive(value)}
      </span>
    );
  if (data.look === 'face') {
    const Face = faces[value - 1] ?? Meh;
    return (
      <Face
        aria-hidden="true"
        className={`inline size-[1.2em] align-[-0.22em] ${inks[value - 1] ?? 'text-muted'}`}
      />
    );
  }
  return (
    <span className="inline-flex gap-0.5 align-[-0.15em]">
      {points.map((point) => (
        <Star
          key={point}
          aria-hidden="true"
          className={`size-[1.05em] ${starClass(point <= value)}`}
        />
      ))}
    </span>
  );
}

/** One of five. Choosing the same one again takes the rating back. */
function PointChoice({
  data,
  lang,
  onChange,
  itemClass,
}: Pick<InlineViewProps<RatingData>, 'data' | 'lang'> & {
  onChange: (value: number) => void;
  itemClass: string;
}) {
  const value = rated(data.value);
  return (
    <ToggleButtonGroup
      isDetached
      aria-label={localizedText(words.rating, lang)}
      size="sm"
      className="inline-flex gap-0 align-middle"
      selectionMode="single"
      selectedKeys={value ? [String(value)] : []}
      onSelectionChange={(keys) => onChange(Number([...keys][0] ?? 0))}
    >
      {points.map((point) => {
        const Face = faces[point - 1];
        return (
          <ToggleButton
            key={point}
            id={String(point)}
            isIconOnly
            variant="ghost"
            aria-label={pointName(point, lang)}
            className={itemClass}
          >
            {data.look === 'face' ? (
              <Face
                aria-hidden="true"
                className={`size-5 ${point === value ? inks[point - 1] : 'text-muted'}`}
              />
            ) : (
              <Star
                aria-hidden="true"
                className={`size-[1.05em] ${starClass(point <= value)}`}
              />
            )}
          </ToggleButton>
        );
      })}
    </ToggleButtonGroup>
  );
}

/** Stars are pressed right in the sentence. The other looks open a panel. */
function RatingControl(props: InlineControlProps<RatingData>) {
  const { data, lang, update, open } = props;
  if (data.look === 'stars')
    return (
      <PointChoice
        data={data}
        lang={lang}
        itemClass="h-6 min-h-0 w-[1.3em] min-w-0 rounded-sm bg-transparent p-0 text-base hover:bg-transparent data-[selected=true]:bg-transparent pointer-coarse:h-11 pointer-coarse:-my-2.5 pointer-coarse:w-7"
        onChange={(value) => {
          update({ value });
          open();
        }}
      />
    );
  const name = localizedText(words.rating, lang);
  const value = rated(data.value);
  // The words on the screen are in the name, for people who speak to click.
  const said =
    data.look === 'number' ? outOfFive(value) : pointName(value, lang);
  return (
    <Button
      size="sm"
      variant="ghost"
      aria-haspopup="dialog"
      aria-label={`${name}: ${said}`}
      excludeFromTabOrder
      className="relative h-auto min-h-0 min-w-0 rounded-md p-0 align-baseline font-[inherit] text-inherit [font-size:inherit] [line-height:inherit] hover:bg-transparent hover:opacity-80 pointer-coarse:after:absolute pointer-coarse:after:-inset-2.5"
      onPress={open}
    >
      <span data-slot="link-icon">
        <RatingView data={data} lang={lang} />
      </span>
    </Button>
  );
}

function RatingPanel(props: InlinePanelProps<RatingData>) {
  const { data, lang, update, remove, close } = props;
  return (
    <div className="flex flex-col gap-2">
      <PointChoice
        data={data}
        lang={lang}
        itemClass="size-9 min-w-9 text-xl"
        onChange={(value) => {
          update({ value });
          close();
        }}
      />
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

/** One to five in a sentence. */
export const rating = defineInline<RatingData>({
  type: 'rating',
  label: words.rating,
  icon: Star,
  keywords: ['rating', 'stars', 'score', '评分', '星级', '打分'],
  data: { value: 0, look: 'stars' },
  toText: ({ value }) =>
    '★'.repeat(rated(value)) + '☆'.repeat(5 - rated(value)),
  toName: ({ value }, lang) => pointName(rated(value), lang),
  fromText: (text) =>
    /^[★☆]{5}$/.test(text) ? { value: text.split('★').length - 1 } : null,
  View: RatingView,
  Control: RatingControl,
  Panel: RatingPanel,
});
