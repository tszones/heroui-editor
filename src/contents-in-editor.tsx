import { $getRoot } from 'lexical';
import { type ReactNode, useMemo } from 'react';
import { type ContentsBlockProps, GuardedContents } from './contents-block.tsx';
import { contentsEntries } from './contents-entries.ts';
import { $sectionsOf } from './section-list.ts';
import { useDocumentOutline } from './use-document-outline.ts';
import { useEditorComposer } from './use-editor-instance.ts';

/** The headings the outline panels list, with the links of the page. */
export function ContentsInEditor({
  definition,
  data,
  isEditable,
  isSelected,
}: ContentsBlockProps): ReactNode {
  const editor = useEditorComposer();
  const { activeKey, entries: outline, goTo } = useDocumentOutline({ editor });
  const entries = useMemo(() => {
    const sections = editor
      .getEditorState()
      .read(() => $sectionsOf($getRoot()));
    const ids = new Map(sections.map(({ key, id }) => [key, id]));
    return contentsEntries(
      outline.map((entry) => ({ ...entry, id: ids.get(entry.key) }))
    );
  }, [editor, outline]);
  const keyOf = (id: string) => entries.find((entry) => entry.id === id)?.key;
  const activeId = entries.find(({ key }) => key === activeKey)?.id ?? null;
  return (
    <GuardedContents
      definition={definition}
      data={data}
      entries={entries}
      activeId={activeId}
      isEditable={isEditable}
      isSelected={isSelected}
      linkTo={({ id }) => ({
        href: `#${id}`,
        'aria-current': id === activeId ? 'true' : undefined,
        onClick: (event) => {
          event.preventDefault();
          const key = keyOf(id);
          if (key) goTo(key);
        },
      })}
    />
  );
}
