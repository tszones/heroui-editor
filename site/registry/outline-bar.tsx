'use client';

import { Button, Dropdown, Label } from '@heroui/react';
import {
  type DocumentOutline,
  EditorPanel,
  type OutlineEntry,
  useDocumentOutline,
  useEditorMessages,
} from 'heroui-editor';
import { ArrowDown, ArrowUp, ChevronDown } from 'lucide-react';

function SectionMenu({
  outline: { entries, goTo },
  current,
}: {
  outline: DocumentOutline;
  current: OutlineEntry;
}) {
  const { outline: labels } = useEditorMessages();
  const title = current.text || labels.untitled;
  return (
    <Dropdown>
      <Button
        variant="ghost"
        aria-label={`${labels.menuLabel}: ${title}`}
        className="h-10 min-w-0 flex-1 justify-start gap-2 rounded-lg px-2.5"
      >
        <span className="truncate font-medium">{title}</span>
        <ChevronDown aria-hidden="true" className="shrink-0 text-muted" />
      </Button>
      <Dropdown.Popover data-editor-overlay="" placement="bottom start">
        <Dropdown.Menu
          aria-label={labels.menuLabel}
          className="max-h-[min(24rem,60vh)] min-w-64 max-w-[calc(100vw-2rem)] overflow-y-auto"
          selectionMode="single"
          selectedKeys={[current.key]}
          onAction={(key) => goTo(String(key))}
        >
          {entries.map(({ key, level, text }) => (
            <Dropdown.Item
              key={key}
              id={key}
              textValue={text || labels.untitled}
              className="min-h-10 rounded-lg"
            >
              <Label
                className={`truncate ${level > 2 ? 'ps-5 text-muted' : ''} ${key === current.key ? 'font-semibold' : 'font-normal'}`}
              >
                {text || labels.untitled}
              </Label>
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}

/** The section being read, always on top. Press it for the others. */
export function OutlineBar() {
  const { outline: labels } = useEditorMessages();
  const outline = useDocumentOutline();
  const { activeKey, entries, goTo } = outline;
  if (entries.length === 0) return null;
  const index = Math.max(
    0,
    entries.findIndex(({ key }) => key === activeKey)
  );
  return (
    <EditorPanel
      role="navigation"
      side="top"
      aria-label={labels.menuLabel}
      className="relative flex shrink-0 items-center gap-1 border-b border-separator bg-surface px-2 py-1.5 text-surface-foreground"
    >
      <SectionMenu outline={outline} current={entries[index]} />
      <span className="px-1 text-xs text-muted tabular-nums">
        {index + 1} / {entries.length}
      </span>
      <Button
        isIconOnly
        variant="ghost"
        aria-label={labels.previous}
        className="size-10 min-w-10 rounded-lg"
        isDisabled={index === 0}
        onPress={() => goTo(entries[index - 1].key)}
      >
        <ArrowUp aria-hidden="true" />
      </Button>
      <Button
        isIconOnly
        variant="ghost"
        aria-label={labels.next}
        className="size-10 min-w-10 rounded-lg"
        isDisabled={index === entries.length - 1}
        onPress={() => goTo(entries[index + 1].key)}
      >
        <ArrowDown aria-hidden="true" />
      </Button>
      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-[-1px] h-0.5 origin-left bg-foreground transition-transform duration-200 motion-reduce:transition-none rtl:origin-right"
        style={{ transform: `scaleX(${(index + 1) / entries.length})` }}
      />
    </EditorPanel>
  );
}
