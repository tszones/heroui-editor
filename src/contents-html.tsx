import type { ReactElement } from 'react';
import type { ItemPlace } from './block-owner.ts';
import { type ContentsEntry, contentsEntries } from './contents-entries.ts';
import type { ContentsParts } from './define-contents.ts';
import { $sectionsOf } from './section-list.ts';

/** The same list where nothing is interactive: exported HTML, the clipboard. */
export function ContentsList({
  entries,
  isNumbered,
}: {
  entries: readonly ContentsEntry[];
  isNumbered: boolean;
}): ReactElement | null {
  if (entries.length === 0) return null;
  const List = isNumbered ? 'ol' : 'ul';
  const { depth } = entries[0];
  const starts = entries.flatMap((entry, index) =>
    entry.depth <= depth ? [index] : []
  );
  return (
    <List>
      {starts.map((start, index) => (
        <li key={entries[start].id}>
          <a href={`#${entries[start].id}`}>{entries[start].text}</a>
          <ContentsList
            entries={entries.slice(start + 1, starts[index + 1])}
            isNumbered={isNumbered}
          />
        </li>
      ))}
    </List>
  );
}

/** For a copy or an export of the editor, which knows the document around it. */
export function contentsMarkup(
  { contents }: Pick<ContentsParts, 'contents'>,
  { data, root }: Pick<ItemPlace, 'root'> & { data: object }
): ReactElement | null {
  if (!root) return null;
  const sections = $sectionsOf(root).filter(({ isNested }) => !isNested);
  return (
    <ContentsList
      entries={contentsEntries(sections)}
      isNumbered={contents.isNumbered?.(data) ?? false}
    />
  );
}
