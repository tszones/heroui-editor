'use client';

import { Button } from '@heroui/react';
import {
  EditorPanel,
  useDocumentOutline,
  useEditorMessages,
} from 'heroui-editor';
import { ChevronRight, ListTree } from 'lucide-react';
import { useState } from 'react';

/** Keys of the headings above each entry, nearest first. */
function parents(entries: readonly { key: string; level: number }[]) {
  const open: { key: string; level: number }[] = [];
  return entries.map((entry) => {
    while (open.length > 0 && open[0].level >= entry.level) open.shift();
    const above = open.map(({ key }) => key);
    open.unshift(entry);
    return above;
  });
}

function Entry({
  text,
  depth,
  isActive,
  isFolded,
  onSelect,
  onToggle,
}: {
  text: string;
  depth: number;
  isActive: boolean;
  isFolded: boolean;
  onSelect: () => void;
  /** Only for a heading with others below it. */
  onToggle?: () => void;
}) {
  const { outline: labels } = useEditorMessages();
  return (
    <li
      className="flex items-center"
      style={{ paddingInlineStart: `${depth}rem` }}
    >
      {onToggle ? (
        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          aria-expanded={!isFolded}
          aria-label={`${isFolded ? labels.expand : labels.collapse}: ${text}`}
          className="size-6 min-w-6 rounded-md text-muted"
          onPress={onToggle}
        >
          <ChevronRight
            aria-hidden="true"
            className={`size-3.5 transition-transform motion-reduce:transition-none ${isFolded ? 'rtl:rotate-180' : 'rotate-90'}`}
          />
        </Button>
      ) : (
        <span className="w-6 shrink-0" />
      )}
      <button
        type="button"
        aria-current={isActive ? 'true' : undefined}
        className="min-w-0 flex-1 cursor-pointer truncate rounded-md px-2 py-1.5 text-start text-sm text-muted outline-none hover:bg-default hover:text-foreground focus-visible:ring-2 focus-visible:ring-focus aria-current:bg-default aria-current:font-medium aria-current:text-foreground"
        onClick={onSelect}
      >
        {text}
      </button>
    </li>
  );
}

/** A column with every heading. Sections fold; the open one is marked. */
export function OutlineTree() {
  const { outline: labels } = useEditorMessages();
  const { activeKey, entries, goTo } = useDocumentOutline();
  const [folded, setFolded] = useState<ReadonlySet<string>>(new Set());
  // Only a narrow editor hides the column until it is asked for.
  const [isOpen, setOpen] = useState(false);
  const above = parents(entries);
  const toggle = (key: string) => {
    const next = new Set(folded);
    if (!next.delete(key)) next.add(key);
    setFolded(next);
  };
  return (
    <EditorPanel
      role="navigation"
      side="start"
      aria-label={labels.menuLabel}
      className={`sticky top-(--editor-view-top) max-h-(--editor-view-height) shrink-0 bg-surface text-surface-foreground @xl/editor:w-60 @xl/editor:border-e @xl/editor:border-separator @max-xl/editor:z-30 @max-xl/editor:self-start ${isOpen ? '@max-xl/editor:-me-[min(18rem,85%)] @max-xl/editor:h-(--editor-view-height) @max-xl/editor:w-[min(18rem,85%)] @max-xl/editor:shadow-overlay' : '@max-xl/editor:-me-12 @max-xl/editor:w-12 @max-xl/editor:bg-transparent @max-xl/editor:pt-1'}`}
      onClose={() => setOpen(false)}
    >
      <Button
        isIconOnly
        variant="ghost"
        aria-expanded={isOpen}
        aria-label={labels.menuLabel}
        className="m-1 size-10 min-w-10 rounded-lg @xl/editor:hidden"
        onPress={() => setOpen(!isOpen)}
      >
        <ListTree aria-hidden="true" className="size-5 rtl:-scale-x-100" />
      </Button>
      <ul
        className={`absolute inset-0 overflow-y-auto p-2 [scrollbar-width:thin] @max-xl/editor:top-12 ${isOpen ? '' : '@max-xl/editor:hidden'}`}
      >
        {entries.length === 0 ? (
          <li className="px-2 py-1.5 text-sm text-muted">{labels.empty}</li>
        ) : null}
        {entries.map(({ key, text }, index) => {
          if (above[index].some((parent) => folded.has(parent))) return null;
          const hasChildren = above[index + 1]?.[0] === key;
          const isFolded = folded.has(key);
          // A folded section stands for everything inside it.
          const isActive =
            key === activeKey ||
            (isFolded &&
              above[
                entries.findIndex((entry) => entry.key === activeKey)
              ]?.includes(key));
          return (
            <Entry
              key={key}
              text={text || labels.untitled}
              depth={above[index].length}
              isActive={isActive}
              isFolded={isFolded}
              onSelect={() => {
                goTo(key);
                setOpen(false);
              }}
              onToggle={hasChildren ? () => toggle(key) : undefined}
            />
          );
        })}
      </ul>
    </EditorPanel>
  );
}
