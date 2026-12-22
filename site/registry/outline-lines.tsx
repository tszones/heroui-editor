'use client';

import {
  EditorPanel,
  useDocumentOutline,
  useEditorMessages,
} from 'heroui-editor';
import { useState } from 'react';

const widths = [
  'w-6 @max-xl/editor:w-3',
  'w-4 @max-xl/editor:w-2',
  'w-2.5 @max-xl/editor:w-1',
];

/** One thin line per heading at the edge. Point at them to read the titles. */
export function OutlineLines() {
  const { outline: labels } = useEditorMessages();
  const { activeKey, entries, goTo } = useDocumentOutline();
  const [isOpen, setOpen] = useState(false);
  if (entries.length === 0) return null;
  const top = Math.min(...entries.map(({ level }) => level));
  return (
    <EditorPanel
      role="navigation"
      side="float"
      aria-label={labels.menuLabel}
      className="absolute inset-y-4 end-4 flex @max-xl/editor:end-0 items-center"
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') setOpen(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') setOpen(false);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onClose={() => setOpen(false)}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-label={labels.menuLabel}
        className="flex max-h-full cursor-pointer flex-col items-end gap-2 overflow-hidden rounded-lg p-2 outline-none @max-xl/editor:px-1 focus-visible:ring-2 focus-visible:ring-focus"
        onClick={() => setOpen(true)}
      >
        {entries.map(({ key, level }) => (
          <span
            key={key}
            className={`h-0.5 shrink-0 rounded-full ${widths[Math.min(level - top, 2)]} ${key === activeKey ? 'bg-foreground' : 'bg-foreground/25'}`}
          />
        ))}
      </button>
      {isOpen ? (
        <ul
          data-editor-overlay=""
          className="absolute end-0 max-h-full w-64 max-w-[70vw] overflow-y-auto rounded-2xl border border-separator bg-overlay p-1.5 text-overlay-foreground shadow-overlay [scrollbar-width:thin]"
        >
          {entries.map(({ key, level, text }) => (
            <li key={key}>
              <button
                type="button"
                aria-current={key === activeKey ? 'true' : undefined}
                className="block w-full cursor-pointer truncate rounded-lg py-1.5 pe-3 text-start text-sm text-muted outline-none hover:bg-default hover:text-foreground focus-visible:bg-default focus-visible:text-foreground aria-current:text-foreground aria-current:font-medium"
                style={{ paddingInlineStart: `${level - top + 0.75}rem` }}
                onClick={() => {
                  goTo(key);
                  setOpen(false);
                }}
              >
                {text || labels.untitled}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </EditorPanel>
  );
}
