import { Toolbar } from '@heroui/react';
import type { LexicalEditor } from 'lexical';
import { type ReactNode, useCallback } from 'react';
import { cn } from './cn.ts';
import { returnToEditor } from './return-to-editor.ts';
import { useEditorComposer } from './use-editor-instance.ts';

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

/**
 * Runs each time the toolbar appears, because it has no size before that, and
 * when the text changes: a centered button moves while its toolbar keeps its size.
 */
function watch(toolbar: HTMLElement, editor: LexicalEditor) {
  let frame = 0;
  const observer = new ResizeObserver(() => keepInside(toolbar));
  observer.observe(toolbar);
  const stop = editor.registerUpdateListener(() => {
    if (toolbar.dataset.shown === undefined) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => keepInside(toolbar));
  });
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    stop();
  };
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
  const editor = useEditorComposer();
  const ref = useCallback(
    (toolbar: HTMLElement | null) =>
      toolbar ? watch(toolbar, editor) : undefined,
    [editor]
  );
  return (
    <div
      ref={ref}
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
      data-block-toolbar={isItem ? 'item' : ''}
      data-shown={isShown || undefined}
      className={cn(
        'absolute z-20 has-[[role=toolbar]:empty]:hidden!',
        isItem
          ? 'start-0 top-full w-max pt-1'
          : 'end-0 bottom-full max-w-full pb-1 data-flipped:top-full data-flipped:bottom-auto data-flipped:pt-1 data-flipped:pb-0 data-flipped:group-has-[[data-block-toolbar=item][data-shown]]/block:pt-14'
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
