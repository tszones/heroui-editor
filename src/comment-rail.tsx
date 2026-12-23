import type { LexicalEditor } from 'lexical';
import { type ReactNode, useCallback, useState } from 'react';
import { stackCards } from './comment-stack.ts';
import type { CommentItem } from './comment-threads.ts';
import { useEditorMessages } from './editor-messages.tsx';
import type { EditorPanelProps } from './editor-panel.tsx';
import { scrollerOf } from './outline-position.ts';
import { EditorPanel } from './side-panel.tsx';
import { type CommentsState, useComments } from './use-comments.ts';
import { useEditorComposer } from './use-editor-instance.ts';
import { useLatest } from './use-latest.ts';

type Tops = ReadonlyMap<string, number>;

const sameTops = (a: Tops, b: Tops) =>
  a.size === b.size && [...b].every(([id, top]) => a.get(id) === top);

function measure(
  root: HTMLElement,
  rail: HTMLElement,
  activeId: string | null
): Tops {
  const origin = rail.getBoundingClientRect().top;
  const cards = [...rail.querySelectorAll<HTMLElement>('[data-comment-card]')];
  const items = cards.flatMap((card) => {
    const id = card.dataset.commentCard ?? '';
    const mark = root.querySelector(
      `[data-heroui-comment-id="${CSS.escape(id)}"]`
    );
    if (!mark) return [];
    const top = Math.round(mark.getBoundingClientRect().top - origin);
    return { id, top, height: card.offsetHeight };
  });
  return stackCards(
    items,
    activeId,
    root.getBoundingClientRect().bottom - origin
  );
}

/** Keeps the rail level with the text while either of them moves. */
function follow(
  editor: LexicalEditor,
  rail: HTMLElement,
  activeId: { readonly current: string | null },
  onTops: (tops: Tops) => void
) {
  let frame = 0;
  const schedule = () => {
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      const root = editor.getRootElement();
      if (root) onTops(measure(root, rail, activeId.current));
    });
  };
  const shift = () => {
    const root = editor.getRootElement();
    const scroller = root?.closest('[data-editor-scroll]');
    rail.style.transform = `translateY(${-(scroller?.scrollTop ?? 0)}px)`;
  };
  const onWheel = (event: WheelEvent) => {
    const root = editor.getRootElement();
    if (root && !event.ctrlKey) scrollerOf(root).scrollBy(0, event.deltaY);
  };
  const events = new AbortController();
  const options = { signal: events.signal, capture: true, passive: true };
  window.addEventListener('scroll', shift, options);
  window.addEventListener('resize', schedule, options);
  rail.parentElement?.addEventListener('wheel', onWheel, options);
  const resize = new ResizeObserver(schedule);
  const observe = () => {
    resize.disconnect();
    for (const card of rail.children) resize.observe(card);
    const root = editor.getRootElement();
    if (root) resize.observe(root);
  };
  const cards = new MutationObserver(() => {
    observe();
    schedule();
  });
  cards.observe(rail, { childList: true });
  observe();
  shift();
  schedule();
  const unregister = editor.registerUpdateListener(schedule);
  return () => {
    cancelAnimationFrame(frame);
    events.abort();
    resize.disconnect();
    cards.disconnect();
    unregister();
  };
}

export interface CommentRailProps
  extends Omit<EditorPanelProps, 'side' | 'aria-label' | 'children'> {
  'aria-label'?: string;
  side?: 'start' | 'end';
  /** Threads to show. Leaves out resolved and lost ones by default. */
  filter?: (thread: CommentItem) => boolean;
  children: (thread: CommentItem, comments: CommentsState) => ReactNode;
}

const isOpen = ({ isResolved, isLost }: CommentItem) => !isResolved && !isLost;

/**
 * A column whose cards stay level with the text they are about. It renders
 * one positioned element per thread; the card inside is yours.
 */
export function CommentRail({
  side = 'end',
  filter = isOpen,
  children,
  ...props
}: CommentRailProps) {
  const editor = useEditorComposer();
  const { comments: labels } = useEditorMessages();
  const comments = useComments();
  const { activeId } = comments;
  const active = useLatest(activeId);
  const [tops, setTops] = useState<Tops>(new Map());
  const attach = useCallback(
    (rail: HTMLElement | null) => {
      if (!rail) return;
      return follow(editor, rail, active, (next) =>
        setTops((current) => (sameTops(current, next) ? current : next))
      );
    },
    [editor, active, activeId]
  );
  const threads = comments.threads.filter(filter);
  if (threads.length === 0) return null;
  return (
    <EditorPanel aria-label={labels.panelTitle} {...props} side={side}>
      <div ref={attach} data-comment-rail="" className="relative">
        {threads.map((thread) => (
          <div
            key={thread.id}
            data-comment-card={thread.id}
            data-active={thread.id === activeId || undefined}
            className="absolute inset-x-0 transition-[top] duration-200 ease-out motion-reduce:transition-none"
            style={{
              top: tops.get(thread.id) ?? 0,
              visibility: tops.has(thread.id) ? undefined : 'hidden',
              zIndex: thread.id === activeId ? 1 : undefined,
            }}
          >
            {children(thread, comments)}
          </div>
        ))}
      </div>
    </EditorPanel>
  );
}
