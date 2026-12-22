import { Toolbar } from '@heroui/react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import type { ReactNode } from 'react';
import { cn } from './cn.ts';
import { returnToEditor } from './return-to-editor.ts';

/** Keeps a toolbar in the visible part of the document: beside or below. */
function keepInside(toolbar: HTMLElement): void {
  toolbar.style.translate = '';
  delete toolbar.dataset.flipped;
  const page = toolbar.closest('[contenteditable="true"]');
  if (!page) return;
  const room = page.getBoundingClientRect();
  toolbar.style.maxWidth = `${room.width - 16}px`;
  const box = toolbar.getBoundingClientRect();
  const top = Math.max(
    room.top,
    page.parentElement?.getBoundingClientRect().top ?? 0
  );
  if (box.top < top) toolbar.dataset.flipped = '';
  const right = Math.max(0, box.right - room.right + 8);
  const left = Math.max(0, room.left + 8 - (box.left - right));
  if (right || left) toolbar.style.translate = `${left - right}px`;
}

/** Runs each time the toolbar appears, because it has no size before that. */
function watch(toolbar: HTMLElement | null) {
  if (!toolbar) return;
  const observer = new ResizeObserver(() => keepInside(toolbar));
  observer.observe(toolbar);
  return () => observer.disconnect();
}

/**
 * Buttons of a block, above it while the writer is in it. It comes before the
 * text in the page, so Shift+Tab reaches it and Escape goes back.
 */
export function BlockToolbar({
  name,
  isShown,
  isItem,
  children,
}: {
  name: string;
  isShown: boolean;
  /** Below an item, because the toolbar of the whole block is above. */
  isItem: boolean;
  children: ReactNode;
}) {
  const [editor] = useLexicalComposerContext();
  return (
    <div
      ref={watch}
      contentEditable={false}
      // After a press with the mouse or a finger, the writer goes on typing.
      onClickCapture={({ currentTarget, detail }) => {
        const focused = document.activeElement;
        const stays =
          detail === 0 ||
          focused instanceof HTMLInputElement ||
          currentTarget.querySelector('[aria-expanded="true"]');
        if (!stays && currentTarget.contains(focused)) returnToEditor(editor);
      }}
      data-block-toolbar=""
      data-shown={isShown || undefined}
      className={cn(
        'absolute z-20',
        isItem
          ? 'start-0 top-full w-max pt-1'
          : 'end-0 bottom-full max-w-full pb-1 data-flipped:top-full data-flipped:bottom-auto data-flipped:pt-1 data-flipped:pb-0'
      )}
    >
      <Toolbar
        aria-label={name}
        className="flex max-w-full items-center gap-0.5 overflow-x-auto rounded-xl border border-separator bg-overlay p-1 text-overlay-foreground shadow-overlay [scrollbar-width:none]"
      >
        {children}
      </Toolbar>
    </div>
  );
}
