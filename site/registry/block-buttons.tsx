'use client';

import { Input } from '@heroui/react';
import {
  BlockChoice,
  BlockTextButton,
  type BlockToolbarProps,
  type BlockViewProps,
  defineBlock,
  useLocalizedText,
} from 'heroui-editor/extend';
import {
  ArrowRight,
  Circle,
  CircleDot,
  Link2,
  MousePointerClick,
  Plus,
  RectangleHorizontal,
  StretchHorizontal,
  TextAlignCenter,
  TextAlignStart,
} from 'lucide-react';
import type { ReactNode } from 'react';

type Place = 'start' | 'center' | 'fill';
type Look = 'main' | 'quiet' | 'text';
interface ButtonData {
  href: string;
  look: Look;
}

const words = {
  add: { en: 'Add button', 'zh-CN': '添加按钮' },
  link: { en: 'Link', 'zh-CN': '链接' },
  look: { en: 'Look', 'zh-CN': '款式' },
  place: { en: 'Position', 'zh-CN': '位置' },
  wrong: {
    en: 'Use an https:// address or a path such as /pricing',
    'zh-CN': '请填 https:// 开头的网址，或 /pricing 这样的路径',
  },
};
const looks = [
  {
    value: 'main',
    label: { en: 'Filled', 'zh-CN': '实心' },
    icon: CircleDot,
  },
  {
    value: 'quiet',
    label: { en: 'Outlined', 'zh-CN': '描边' },
    icon: Circle,
  },
  {
    value: 'text',
    label: { en: 'Text with arrow', 'zh-CN': '文字加箭头' },
    icon: ArrowRight,
  },
] as const;
const places = [
  {
    value: 'start',
    label: { en: 'At the start', 'zh-CN': '靠左' },
    icon: TextAlignStart,
  },
  {
    value: 'center',
    label: { en: 'Centered', 'zh-CN': '居中' },
    icon: TextAlignCenter,
  },
  {
    value: 'fill',
    label: { en: 'Full width', 'zh-CN': '占满一行' },
    icon: StretchHorizontal,
  },
] as const;

/** `example.com` becomes `https://example.com`. Null for anything unsafe. */
function linkOf(value: string): string | null {
  const text = value.trim();
  if (/^(\/(?!\/)|#)\S*$/.test(text)) return text;
  const url = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`;
  try {
    const { protocol, hostname, href } = new URL(url);
    return protocol === 'https:' && hostname.includes('.') ? href : null;
  } catch {
    return null;
  }
}

const shapes: Record<Look, string> = {
  main: 'rounded-full bg-accent px-5 text-accent-foreground hover:bg-accent-hover',
  quiet:
    'rounded-full border border-border px-5 text-foreground hover:bg-default',
  text: 'px-1 text-accent-soft-foreground underline-offset-4 hover:underline',
};
/** What to type is written on the accent color here, where gray cannot be read. */
const hint =
  '[--muted:color-mix(in_oklab,var(--accent-foreground)_80%,transparent)]';
const shapeOf = (look: Look) =>
  `inline-flex min-h-10 min-w-16 items-center justify-center gap-1.5 text-center text-sm font-medium transition-colors pointer-coarse:min-h-11 ${shapes[look] ?? shapes.main}`;

/** Drawn here: the icons of lucide-react 1.x call a hook, which HTML made on a server has not. */
const Arrow = ({ look }: { look: Look }) =>
  look === 'text' ? (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-4 shrink-0 fill-none stroke-2 stroke-current"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12h14m-7-7 7 7-7 7" />
    </svg>
  ) : null;

/** What readers press. Without a safe link it is just the text. */
function ButtonLink({
  data: { href, look },
  children,
}: {
  data: ButtonData;
  children?: ReactNode;
}) {
  const link = linkOf(href);
  const Tag = link ? 'a' : 'span';
  return (
    <Tag
      {...(link ? { href: link } : {})}
      className={`${shapeOf(look)} h-full w-full`}
    >
      {children}
      <Arrow look={look} />
    </Tag>
  );
}

function ButtonView(props: BlockViewProps<ButtonData>) {
  if (!props.isEditable) return <ButtonLink {...props} />;
  return (
    <div
      className={`${shapeOf(props.data.look)} h-full w-full cursor-text ${props.data.look === 'main' ? hint : ''}`}
    >
      {props.children}
      <Arrow look={props.data.look} />
    </div>
  );
}

function ButtonToolbar({ data, update }: BlockToolbarProps<ButtonData>) {
  const text = useLocalizedText();
  const isWrong = data.href.trim() !== '' && linkOf(data.href) === null;
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1">
        <Link2 aria-hidden="true" className="ms-2 size-4 shrink-0 text-muted" />
        <Input
          aria-label={text(words.link)}
          aria-invalid={isWrong || undefined}
          placeholder="https://"
          dir="ltr"
          inputMode="url"
          value={data.href}
          onChange={({ target }) => update({ href: target.value })}
          className="h-8 w-44 min-w-0 pointer-coarse:h-11"
        />
        <BlockChoice
          label={words.look}
          value={data.look}
          options={looks}
          onChange={(look) => update({ look })}
        />
      </div>
      {isWrong ? (
        <p
          role="alert"
          className="max-w-72 px-2 py-1 text-xs text-danger-soft-foreground"
        >
          {text(words.wrong)}
        </p>
      ) : null}
    </div>
  );
}

function RowToolbar({
  data,
  update,
  addItem,
}: BlockToolbarProps<{ place: Place }>) {
  return (
    <>
      <BlockChoice
        label={words.place}
        value={data.place}
        options={places}
        onChange={(place) => update({ place })}
      />
      <BlockTextButton label={words.add} icon={Plus} onPress={addItem} />
    </>
  );
}

const button = defineBlock<ButtonData>({
  type: 'link-button',
  label: { en: 'Button', 'zh-CN': '按钮' },
  icon: RectangleHorizontal,
  content: 'text',
  placeholder: { en: 'Label', 'zh-CN': '按钮文字' },
  data: { href: '', look: 'main' },
  isBlank: () => true,
  className: 'relative',
  View: ButtonView,
  Toolbar: ButtonToolbar,
  toHtml: ButtonLink,
  toMarkdown: ({ href }, text) => {
    const link = linkOf(href);
    return link ? `[${text}](${link})` : text;
  },
});

const rows: Record<Place, string> = {
  start: 'flex flex-wrap items-center gap-3',
  center: 'flex flex-wrap items-center justify-center gap-3',
  fill: 'grid auto-cols-fr gap-3 sm:grid-flow-col',
};

/** One or more buttons that open a link. */
export const buttons = defineBlock<{ place: Place }>({
  type: 'link-buttons',
  label: { en: 'Buttons', 'zh-CN': '按钮' },
  icon: MousePointerClick,
  keywords: ['cta', 'link', '链接', '行动'],
  content: 'items',
  item: button,
  data: { place: 'start' },
  contentClassName: ({ data }) => rows[data.place] ?? rows.start,
  View: ({ children }) => children,
  Toolbar: RowToolbar,
  toHtml: ({ children }) => children,
  toMarkdown: (_, text) => text.replace(/\n+/g, ' '),
});
