'use client';

import {
  BlockChoice,
  type BlockToolbarProps,
  type ContentsViewProps,
  defineContents,
  useLocalizedText,
} from 'heroui-editor/extend';
import { ListOrdered, ListTree, TableOfContents, Tags } from 'lucide-react';

type Look = 'list' | 'numbers' | 'row';
interface ContentsData {
  look: Look;
}

/** Smaller headings than this stay out of the list. */
const deepest = 2;

const words = {
  contents: { en: 'Table of contents', 'zh-CN': '目录' },
  empty: {
    en: 'Headings you write appear here',
    'zh-CN': '写了标题，这里就有目录',
  },
  look: { en: 'Look', 'zh-CN': '款式' },
};
const looks = [
  {
    value: 'list',
    label: { en: 'Indented', 'zh-CN': '缩进' },
    icon: ListTree,
  },
  {
    value: 'numbers',
    label: { en: 'Numbered', 'zh-CN': '带编号' },
    icon: ListOrdered,
  },
  {
    value: 'row',
    label: { en: 'In a row', 'zh-CN': '排成一行' },
    icon: Tags,
  },
] as const;

type Props = ContentsViewProps<ContentsData>;

const link = 'outline-none focus-visible:ring-2 focus-visible:ring-focus';

/** A line down the side, thicker beside the section on the screen. */
function Indented({ entries, linkTo }: Props) {
  return (
    <ul className="m-0 list-none border-s border-separator p-0">
      {entries.map((entry) => (
        <li key={entry.id} className="m-0 p-0">
          <a
            {...linkTo(entry)}
            className={`${link} -ms-px block w-fit max-w-full rounded-e-md border-s-2 border-transparent py-1 pe-2 text-sm leading-6 text-muted no-underline hover:text-foreground aria-current:border-accent aria-current:font-medium aria-current:text-foreground pointer-coarse:py-2`}
            style={{ paddingInlineStart: `${entry.depth + 1}rem` }}
          >
            {entry.text}
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Numbers in a column of their own, with a rule above every main section. */
function Numbered({ entries, linkTo }: Props) {
  return (
    <ol className="m-0 list-none border-b border-separator p-0">
      {entries.map((entry) => (
        <li
          key={entry.id}
          className={`m-0 p-0 ${entry.depth === 0 ? 'border-t border-separator' : ''}`}
        >
          <a
            {...linkTo(entry)}
            className={`${link} group/line flex w-fit max-w-full rounded-md gap-3 leading-6 text-foreground no-underline hover:text-accent aria-current:text-accent ${entry.depth === 0 ? 'py-2.5 text-base font-medium' : 'pb-2 text-sm'}`}
          >
            <span className="w-10 shrink-0 text-muted tabular-nums group-aria-current/line:text-accent">
              {entry.number}
            </span>
            <span className="min-w-0 flex-1">{entry.text}</span>
          </a>
        </li>
      ))}
    </ol>
  );
}

/** Only the main sections, side by side. For a short text. */
function Row({ entries, linkTo }: Props) {
  return (
    <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
      {entries
        .filter(({ depth }) => depth === 0)
        .map((entry) => (
          <li key={entry.id} className="m-0 min-w-0 p-0">
            <a
              {...linkTo(entry)}
              className="block max-w-full truncate rounded-full bg-default px-3.5 py-1 text-sm leading-6 text-foreground no-underline outline-none hover:bg-default-hover focus-visible:ring-2 focus-visible:ring-focus aria-current:bg-accent-soft aria-current:text-accent-soft-foreground pointer-coarse:py-2"
            >
              {entry.text}
            </a>
          </li>
        ))}
    </ul>
  );
}

const views = { list: Indented, numbers: Numbered, row: Row };

function Contents({ entries, ...props }: Props) {
  const text = useLocalizedText();
  const shown = entries.filter(({ depth }) => depth <= deepest);
  const View = views[props.data.look] ?? Indented;
  if (shown.length === 0)
    return props.isEditable ? (
      <p className="m-0 rounded-xl bg-default px-3.5 py-2.5 text-sm text-muted">
        {text(words.empty)}
      </p>
    ) : null;
  return (
    <nav dir="auto" aria-label={text(words.contents)}>
      <View {...props} entries={shown} />
    </nav>
  );
}

function ContentsToolbar({ data, update }: BlockToolbarProps<ContentsData>) {
  return (
    <BlockChoice
      label={words.look}
      value={data.look}
      options={looks}
      onChange={(look) => update({ look })}
    />
  );
}

/** Lists the headings of the document and follows them. */
export const contents = defineContents<ContentsData>({
  type: 'contents',
  label: words.contents,
  icon: TableOfContents,
  keywords: ['toc', 'outline', 'index', '目录', '大纲'],
  data: { look: 'list' },
  View: Contents,
  Toolbar: ContentsToolbar,
  isNumbered: ({ look }) => look === 'numbers',
});
