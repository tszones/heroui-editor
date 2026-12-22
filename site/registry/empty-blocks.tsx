'use client';

import {
  type BlockType,
  EmptyDocument,
  useEditorMessages,
} from 'heroui-editor';
import {
  Heading1,
  ListChecks,
  ListOrdered,
  type LucideIcon,
  TextQuote,
} from 'lucide-react';

const starts: { type: BlockType; icon: LucideIcon }[] = [
  { type: 'h1', icon: Heading1 },
  { type: 'check', icon: ListChecks },
  { type: 'number', icon: ListOrdered },
  { type: 'quote', icon: TextQuote },
];

/** Kinds of blocks to begin with, as quiet rows under the first line. */
export function EmptyBlocks() {
  const { blocks } = useEditorMessages();
  return (
    <EmptyDocument className="absolute start-5 top-16 w-60 max-w-[calc(100%-2.5rem)]">
      {({ start }) => (
        <ul className="flex flex-col">
          {starts.map(({ type, icon: Icon }) => (
            <li key={type}>
              <button
                type="button"
                className="flex h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-start text-muted outline-none hover:bg-default hover:text-foreground focus-visible:ring-2 focus-visible:ring-focus"
                onClick={() => start(type)}
              >
                <Icon aria-hidden="true" className="size-5" />
                {blocks[type as keyof typeof blocks]}
              </button>
            </li>
          ))}
        </ul>
      )}
    </EmptyDocument>
  );
}
