'use client';

import { Button } from '@heroui/react';
import {
  BlockChoice,
  type BlockHtmlProps,
  type BlockToolbarProps,
  defineBlock,
  useLocalizedText,
} from 'heroui-editor/extend';
import {
  CircleQuestionMark,
  Columns2,
  LayoutGrid,
  ListCollapse,
  Plus,
} from 'lucide-react';

type Look = 'fold' | 'columns' | 'cards';
interface FaqData {
  look: Look;
}

const words = {
  add: { en: 'Add question', 'zh-CN': '添加问题' },
  look: { en: 'Look', 'zh-CN': '款式' },
};
const looks = [
  {
    value: 'fold',
    label: { en: 'Answers fold away', 'zh-CN': '答案可以收起' },
    icon: ListCollapse,
  },
  {
    value: 'columns',
    label: { en: 'Question beside answer', 'zh-CN': '左问右答' },
    icon: Columns2,
  },
  {
    value: 'cards',
    label: { en: 'Cards', 'zh-CN': '卡片' },
    icon: LayoutGrid,
  },
] as const;

const lookOf = ({ look }: Readonly<Record<string, unknown>>): Look =>
  looks.find(({ value }) => value === look)?.value ?? 'fold';

/** Drawn here: the icons of lucide-react 1.x call a hook, which HTML made on a server has not. */
const Chevron = ({ className }: { className: string }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="m6 9 6 6 6-6" />
  </svg>
);

/**
 * Writers always see the answers. Readers open them one by one, with a plain
 * `<details>`: it works without scripts, and searching the page finds the text.
 */
function Question({
  parentData,
  parts,
  children,
  index,
}: Pick<
  BlockHtmlProps<object>,
  'parentData' | 'parts' | 'children' | 'index'
>) {
  const look = lookOf(parentData);
  if (look === 'columns')
    return <div className="border-t border-separator py-5">{children}</div>;
  if (look === 'cards')
    return (
      <div className="h-full rounded-xl border border-separator bg-surface p-5 text-surface-foreground">
        {children}
      </div>
    );
  if (!parts)
    return (
      <div className="flex gap-3 border-b border-separator py-4">
        <div className="min-w-0 flex-1">{children}</div>
        <Chevron className="mt-1.5 size-4 shrink-0 text-muted" />
      </div>
    );
  return (
    <details
      open={index === 0}
      className="group/question border-b border-separator"
    >
      <summary className="flex cursor-pointer list-none items-start gap-3 rounded-md py-4 outline-none focus-visible:outline-2 focus-visible:outline-focus [&::-webkit-details-marker]:hidden [&_:is(h1,h2,h3,h4,h5,h6)]:my-0">
        <span className="min-w-0 flex-1">{parts.title}</span>
        <Chevron className="mt-1.5 size-4 shrink-0 text-muted transition-transform group-open/question:rotate-180 motion-reduce:transition-none" />
      </summary>
      <div className="pe-7 pb-4">{parts.body}</div>
    </details>
  );
}

function FaqToolbar({ data, update, addItem }: BlockToolbarProps<FaqData>) {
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

const question = defineBlock({
  type: 'question',
  label: { en: 'Question', 'zh-CN': '问题' },
  icon: CircleQuestionMark,
  content: 'blocks',
  title: { en: 'Question', 'zh-CN': '问题' },
  placeholder: { en: 'Answer', 'zh-CN': '回答' },
  data: {},
  className: 'relative',
  // The title is the first line of the text, and the answer is all the others.
  contentClassName: ({ parentData }) =>
    lookOf(parentData) === 'columns'
      ? 'sm:grid sm:grid-cols-[2fr_3fr] sm:gap-x-8 sm:*:col-start-2 sm:[&>:first-child]:col-start-1 sm:[&>:first-child]:row-span-[99] sm:[&>:nth-child(2)]:mt-0'
      : undefined,
  View: Question,
  toHtml: Question,
});

/** Questions with answers below, beside or in cards. */
export const faq = defineBlock<FaqData>({
  type: 'faq',
  label: { en: 'Questions and answers', 'zh-CN': '常见问题' },
  icon: CircleQuestionMark,
  keywords: ['faq', 'accordion', '问答'],
  content: 'items',
  item: question,
  data: { look: 'fold' },
  contentClassName: ({ data }) =>
    data.look === 'cards' ? 'grid gap-3 sm:grid-cols-2' : undefined,
  View: ({ children }) => children,
  Toolbar: FaqToolbar,
  toHtml: ({ children }) => children,
});
