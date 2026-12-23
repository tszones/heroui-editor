'use client';

import {
  BlockChoice,
  type BlockHtmlProps,
  BlockTextButton,
  defineBlock,
  ImageSourceField,
  imageSource,
} from 'heroui-editor/extend';
import {
  Contact,
  LayoutGrid,
  Rows3,
  UserPlus,
  UserRound,
  Users,
} from 'lucide-react';

type Look = 'cards' | 'rows' | 'byline';
interface PersonData {
  src: string;
}

const words = {
  add: { en: 'Add person', 'zh-CN': '添加一个人' },
  look: { en: 'Look', 'zh-CN': '样式' },
};
const looks = [
  { value: 'cards', label: { en: 'Cards', 'zh-CN': '卡片' }, icon: LayoutGrid },
  {
    value: 'rows',
    label: { en: 'One per line', 'zh-CN': '每行一个' },
    icon: Rows3,
  },
  {
    value: 'byline',
    label: { en: 'Small, side by side', 'zh-CN': '小号并排' },
    icon: Contact,
  },
] as const;

const lookOf = ({ look }: Readonly<Record<string, unknown>>): Look =>
  looks.find(({ value }) => value === look)?.value ?? 'cards';

const frames: Record<Look, string> = {
  cards:
    'h-full flex-col items-center gap-3 rounded-xl bg-surface p-5 text-center shadow-surface',
  rows: 'gap-5 border-b border-separator py-5',
  byline: 'items-center gap-3',
};
const sizes: Record<Look, string> = {
  cards: 'size-20',
  rows: 'size-14',
  byline: 'size-10',
};
const texts: Record<Look, string> = {
  cards: '[&_h3]:text-base!',
  rows: 'flex-1 [&_h3]:text-lg!',
  byline: 'leading-5 [&_h3]:text-sm! [&_h3]:leading-5! [&_p]:my-0!',
};

/**
 * The name stands next to the picture, so the picture needs no words. Without
 * one the figure is drawn here: the icons of lucide-react 1.x call a hook,
 * which HTML made on a server has not.
 */
function Face({ src, size }: { src: string; size: string }) {
  const address = imageSource(src);
  return address ? (
    <img
      src={address}
      alt=""
      loading="lazy"
      draggable={false}
      className={`${size} m-0 shrink-0 rounded-full bg-default object-cover`}
    />
  ) : (
    <span
      className={`${size} flex shrink-0 items-center justify-center rounded-full bg-default text-muted`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-1/2 fill-none stroke-2 stroke-current"
        strokeLinecap="round"
      >
        <circle cx="12" cy="8" r="5" />
        <path d="M20 21a8 8 0 0 0-16 0" />
      </svg>
    </span>
  );
}

function Person({ data, parentData, children }: BlockHtmlProps<PersonData>) {
  const look = lookOf(parentData);
  return (
    <div className={`flex ${frames[look]}`}>
      <Face src={data.src} size={sizes[look]} />
      <div
        className={`min-w-0 text-sm text-muted [&_h3]:my-0! [&_h3]:font-semibold [&_h3]:text-foreground ${texts[look]}`}
      >
        {children}
      </div>
    </div>
  );
}

const person = defineBlock<PersonData>({
  type: 'person',
  label: { en: 'Person', 'zh-CN': '一个人' },
  icon: UserRound,
  content: 'blocks',
  title: { en: 'Name', 'zh-CN': '姓名' },
  placeholder: { en: 'What they do', 'zh-CN': '做什么的' },
  data: { src: '' },
  className: 'relative min-w-0',
  View: Person,
  Toolbar: ({ data, update }) => (
    <ImageSourceField value={data.src} onChange={(src) => update({ src })} />
  ),
  toHtml: Person,
});

const grids: Record<Look, string> = {
  cards:
    'grid grid-cols-[repeat(auto-fit,minmax(min(11rem,100%),1fr))] gap-3 sm:[&>*]:max-w-80',
  rows: 'border-t border-separator',
  byline: 'flex flex-wrap gap-x-8 gap-y-4',
};

/** The people behind something: name, picture and a few words. */
export const people = defineBlock<{ look: Look }>({
  type: 'people',
  label: { en: 'People', 'zh-CN': '人物卡' },
  icon: Users,
  keywords: ['team', 'author', 'profile', '团队', '作者', '嘉宾'],
  content: 'items',
  item: person,
  data: { look: 'cards' },
  contentClassName: ({ data }) => grids[lookOf({ ...data })],
  View: ({ children }) => children,
  Toolbar: ({ data, update, addItem }) => (
    <>
      <BlockChoice
        label={words.look}
        value={data.look}
        options={looks}
        onChange={(look) => update({ look })}
      />
      <BlockTextButton label={words.add} icon={UserPlus} onPress={addItem} />
    </>
  ),
  toHtml: ({ children }) => children,
});
