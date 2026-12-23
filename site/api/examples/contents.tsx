import { type LinkTarget, searchSections } from 'heroui-editor';
import {
  type ContentsDefinition,
  type ContentsEntry,
  type ContentsLink,
  type ContentsOptions,
  type ContentsViewProps,
  defineContents,
} from 'heroui-editor/extend';
import type { LexicalEditor } from 'heroui-editor/runtime';
import { TableOfContents } from 'lucide-react';

type Fields = { isNumbered: boolean };

// #region ContentsViewProps
function Contents({ data, entries, linkTo }: ContentsViewProps<Fields>) {
  return (
    <nav aria-label="Contents">
      {entries.map((entry) => (
        <Line
          key={entry.id}
          entry={entry}
          link={linkTo(entry)}
          isNumbered={data.isNumbered}
        />
      ))}
    </nav>
  );
}
// #endregion

// #region ContentsEntry ContentsLink
function Line({
  entry,
  link,
  isNumbered,
}: {
  entry: ContentsEntry;
  link: ContentsLink;
  isNumbered: boolean;
}) {
  return (
    <a {...link} style={{ marginInlineStart: `${entry.depth}rem` }}>
      {isNumbered ? `${entry.number} ` : null}
      {entry.text}
    </a>
  );
}
// #endregion

// #region defineContents ContentsOptions ContentsDefinition
const options: ContentsOptions<Fields> = {
  type: 'contents',
  label: { en: 'Table of contents', 'zh-CN': '目录' },
  icon: TableOfContents,
  data: { isNumbered: true },
  View: Contents,
  isNumbered: ({ isNumbered }) => isNumbered,
};
export const contents: ContentsDefinition<Fields> = defineContents(options);
// #endregion

// #region searchSections
export function headingsWith(
  editor: LexicalEditor,
  words: string
): LinkTarget[] {
  return searchSections(editor, words);
}
// #endregion
