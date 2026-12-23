'use client';

import { Button } from '@heroui/react';
import {
  BlockChoice,
  type BlockHtmlProps,
  type BlockViewProps,
  defineBlock,
  ImageAction,
  ImageAltField,
  ImageField,
  imageSource,
  useLocalizedText,
} from 'heroui-editor/extend';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeftRight,
  GalleryHorizontal,
  Images,
  LayoutGrid,
  SquareSplitHorizontal,
} from 'lucide-react';
import { type ReactNode, useRef, useState } from 'react';

type Look = 'grid' | 'slide' | 'compare';
interface PictureData {
  src: string;
  alt: string;
}

const words = {
  add: { en: 'Add pictures', 'zh-CN': '添加图片' },
  look: { en: 'Look', 'zh-CN': '样式' },
  next: { en: 'Next picture', 'zh-CN': '下一张' },
  back: { en: 'Previous picture', 'zh-CN': '上一张' },
  split: { en: 'Before and after', 'zh-CN': '前后对比' },
};
const looks = [
  { value: 'grid', label: { en: 'Grid', 'zh-CN': '网格' }, icon: LayoutGrid },
  {
    value: 'slide',
    label: { en: 'One by one', 'zh-CN': '左右翻' },
    icon: GalleryHorizontal,
  },
  {
    value: 'compare',
    label: words.split,
    icon: SquareSplitHorizontal,
  },
] as const;

const asPicture = (src: string) => ({ src });
const lookOf = ({ look }: Readonly<Record<string, unknown>>): Look =>
  looks.find(({ value }) => value === look)?.value ?? 'grid';

/** A picture with its caption. Every look has one shape for all pictures. */
function Picture(
  props: BlockHtmlProps<PictureData> & { empty?: ReactNode; clipPath?: string }
) {
  const { data, parentData, clipPath } = props;
  const src = imageSource(data.src);
  const isGrid = lookOf(parentData) === 'grid';
  return (
    <figure className="m-0 flex flex-col gap-2">
      {src ? (
        <img
          src={src}
          alt={data.alt}
          loading="lazy"
          draggable={false}
          style={{ clipPath }}
          className={`${isGrid ? 'aspect-[4/3]' : 'aspect-[3/2]'} m-0 w-full rounded-xl bg-default object-cover`}
        />
      ) : (
        props.empty
      )}
      <figcaption className="text-sm text-muted">{props.children}</figcaption>
    </figure>
  );
}

function PictureView(props: BlockViewProps<PictureData>) {
  const { index, isEditable, update, addItems } = props;
  const fill = ([src, ...more]: string[]) => {
    update({ src });
    addItems(more.map(asPicture));
  };
  const isOver = !isEditable && lookOf(props.parentData) === 'compare';
  return (
    <Picture
      {...props}
      clipPath={isOver && index === 1 ? 'inset(0 0 0 var(--cut))' : undefined}
      empty={isEditable && <ImageField onDone={fill} className="min-h-36" />}
    />
  );
}

/** Two pictures on top of each other. Drag across them, or use arrow keys. */
function Compare({ children }: { children?: ReactNode }) {
  const text = useLocalizedText();
  const [cut, setCut] = useState(50);
  return (
    <div
      style={{ '--cut': `${cut}%` } as object}
      className="relative [&_.gallery-pair]:grid-cols-1 [&_.gallery-pair>:nth-child(-n+2)]:[grid-area:1/1] [&_.gallery-pair>:nth-child(1)_figcaption]:me-[50%] [&_.gallery-pair>:nth-child(2)_figcaption]:ms-[50%] [&_.gallery-pair>:nth-child(2)_figcaption]:text-end"
    >
      {children}
      <div dir="ltr" className="absolute inset-x-0 top-0 aspect-[3/2]">
        <input
          type="range"
          aria-label={text(words.split)}
          value={cut}
          onChange={({ target }) => setCut(Number(target.value))}
          className="peer absolute inset-0 size-full cursor-ew-resize touch-pan-y opacity-0"
        />
        <span className="pointer-events-none absolute inset-y-0 left-(--cut) flex w-0.5 -translate-x-1/2 items-center justify-center bg-surface ring-focus peer-focus-visible:ring-2">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface text-surface-foreground shadow-overlay">
            <ChevronsLeftRight aria-hidden="true" className="size-4" />
          </span>
        </span>
      </div>
    </div>
  );
}

/** One picture at a time. Swipe, or use the arrows. */
function Slides({ count, children }: { count: number; children?: ReactNode }) {
  const text = useLocalizedText();
  const frame = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const go = (index: number) =>
    frame.current?.querySelectorAll('figure')[index]?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'center',
    });
  return (
    <div
      ref={frame}
      onScrollCapture={({ target }) => {
        const { scrollLeft, clientWidth } = target as HTMLElement;
        setAt(Math.round(Math.abs(scrollLeft) / clientWidth));
      }}
    >
      {children}
      <div className="mt-2 flex items-center justify-center gap-2 text-sm text-muted tabular-nums">
        {[-1, 1].map((step) => {
          const Icon = step < 0 ? ChevronLeft : ChevronRight;
          return (
            <Button
              key={step}
              isIconOnly
              size="sm"
              variant="ghost"
              aria-label={text(step < 0 ? words.back : words.next)}
              isDisabled={at + step < 0 || at + step >= count}
              onPress={() => go(at + step)}
              className={`pointer-coarse:size-11 rtl:rotate-180 ${step > 0 ? 'order-last' : ''}`}
            >
              <Icon aria-hidden="true" className="size-4" />
            </Button>
          );
        })}
        <span aria-live="polite">{`${at + 1} / ${count}`}</span>
      </div>
    </div>
  );
}

function GalleryView(props: BlockViewProps<{ look: Look }>) {
  const { data, count, isEditable, children } = props;
  if (data.look === 'slide') return <Slides count={count}>{children}</Slides>;
  if (data.look === 'compare' && !isEditable && count > 1)
    return <Compare>{children}</Compare>;
  return children;
}

const picture = defineBlock<PictureData>({
  type: 'gallery-picture',
  label: { en: 'Picture', 'zh-CN': '图片' },
  icon: Images,
  content: 'text',
  placeholder: { en: 'Caption', 'zh-CN': '图片说明' },
  data: { src: '', alt: '' },
  className: 'relative',
  View: PictureView,
  Toolbar: ({ data, update }) =>
    data.src && (
      <ImageAltField value={data.alt} onChange={(alt) => update({ alt })} />
    ),
  toHtml: Picture,
  toMarkdown: ({ src, alt }, text) => {
    const safe = imageSource(src);
    const name = (alt || text).replace(/[[\]\n]/g, ' ');
    return [safe && `![${name}](${safe})`, text].filter(Boolean).join('\n\n');
  },
});

const rows: Record<Look, string> = {
  grid: 'grid grid-cols-2 gap-3 sm:grid-cols-3',
  slide:
    'flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&>*]:w-full [&>*]:shrink-0 [&>*]:snap-center',
  compare: 'gallery-pair grid grid-cols-2 gap-3',
};

/** Pictures with captions: a grid, one by one, or before and after. */
export const gallery = defineBlock<{ look: Look }>({
  type: 'gallery',
  label: { en: 'Pictures', 'zh-CN': '图片组' },
  icon: Images,
  keywords: ['gallery', 'carousel', 'compare', '相册', '轮播', '对比'],
  content: 'items',
  item: picture,
  data: { look: 'grid' },
  contentClassName: ({ data }) => rows[lookOf({ ...data })],
  View: GalleryView,
  Toolbar: ({ data, update, addItem, addItems }) => (
    <>
      <BlockChoice
        label={words.look}
        value={data.look}
        options={looks}
        onChange={(look) => update({ look })}
      />
      <ImageAction
        label={words.add}
        onPress={addItem}
        onDone={(list) => addItems(list.map(asPicture))}
      />
    </>
  ),
  toHtml: ({ children }) => children,
});
