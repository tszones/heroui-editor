import { Surface } from '@heroui/react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import type { BaseSelection, LexicalEditor } from 'lexical';
import { type RefObject, useEffect, useRef, useState } from 'react';
import { createCommentThread } from './comment-commands.ts';
import { CommentComposer } from './comment-composer.tsx';
import { useEditorMessages } from './editor-messages.tsx';
import {
  measurePanel,
  readSelectionAnchor,
} from './floating-toolbar-anchor.ts';
import { FloatingToolbarPanel } from './floating-toolbar-panel.tsx';
import {
  type FloatingPlacement,
  movedBeyondThreshold,
  placeFloatingPanel,
} from './floating-toolbar-position.ts';
import { LinkInput } from './link-input.tsx';
import { $readLinkUrl, applyLink, captureSelection } from './link-url.ts';
import { registerViewportDismiss } from './viewport-dismiss.ts';

type LinkDraft = { selection: BaseSelection | null; url: string | null };
type CommentDraft = { selection: BaseSelection | null };

function trackFloatingPlacement({
  editor,
  toolbarRef,
  onPlacement,
  onDismiss,
}: {
  editor: LexicalEditor;
  toolbarRef: RefObject<HTMLDivElement | null>;
  onPlacement: (next: FloatingPlacement | null, force: boolean) => void;
  onDismiss: () => void;
}) {
  let lastRead: NonNullable<ReturnType<typeof readSelectionAnchor>> | null =
    null;
  const update = (force = false, allowPanelFocus = false) => {
    const panel = toolbarRef.current;
    const focusedInside = panel?.contains(document.activeElement) ?? false;
    if (focusedInside && !allowPanelFocus) return;
    const read = readSelectionAnchor(editor, panel);
    if (read) lastRead = read;
    if (!read && focusedInside && lastRead) {
      onPlacement(placeForAnchor(lastRead, panel), force);
      return;
    }
    if (!read) {
      lastRead = null;
      onPlacement(null, force);
      return;
    }
    onPlacement(placeForAnchor(read, panel), force);
  };
  const onSelectionChange = () => update();
  const onResize = () => update(true, true);

  const unregister = editor.registerUpdateListener(() => update());
  const observer = new ResizeObserver(() => update(true, true));
  if (toolbarRef.current) observer.observe(toolbarRef.current);
  const unregisterViewport = registerViewportDismiss(onDismiss, toolbarRef);
  // Selection can move into another editor without updating this document.
  document.addEventListener('selectionchange', onSelectionChange);
  window.addEventListener('resize', onResize);

  return () => {
    unregister();
    observer.disconnect();
    unregisterViewport();
    document.removeEventListener('selectionchange', onSelectionChange);
    window.removeEventListener('resize', onResize);
  };
}

/**
 * Keeps the panel inside the window next to the selection. The panel is
 * measured while hidden, so the first paint already has its real size.
 * Resizing the link/comment state reuses the saved selection anchor.
 */
function useFloatingPlacement(
  editor: LexicalEditor,
  setLink: (value: null) => void,
  toolbarRef: RefObject<HTMLDivElement | null>
) {
  const [placement, setPlacement] = useState<FloatingPlacement | null>(null);
  const placementRef = useRef<FloatingPlacement | null>(null);

  useEffect(() => {
    const commit = (next: FloatingPlacement | null, force: boolean) => {
      if (!force && !movedBeyondThreshold(placementRef.current, next)) return;
      placementRef.current = next;
      setPlacement(next);
      if (!next) setLink(null);
    };
    const dismiss = () => {
      placementRef.current = null;
      setPlacement(null);
      setLink(null);
    };
    return trackFloatingPlacement({
      editor,
      toolbarRef,
      onPlacement: commit,
      onDismiss: dismiss,
    });
  }, [editor, setLink, toolbarRef]);

  return placement;
}

/**
 * Where the panel belongs for a checked selection anchor. A caret inside the
 * panel means "skip this tick": the user is typing in the link field, not
 * moving the selection. A panel resize while typing still needs the new width
 * to stay inside the viewport, so it reuses the saved anchor.
 */
function placeForAnchor(
  read: NonNullable<ReturnType<typeof readSelectionAnchor>>,
  panel: HTMLElement | null
): FloatingPlacement | null {
  return placeFloatingPanel(read.anchor, measurePanel(panel), {
    width: window.innerWidth,
    height: window.innerHeight,
    topInset: read.topInset,
  });
}

export function FloatingToolbar({
  comments = false,
  commentAuthor,
}: {
  comments?: boolean;
  commentAuthor?: string;
}) {
  const [editor] = useLexicalComposerContext();
  const { floatingToolbar } = useEditorMessages();
  const [link, setLink] = useState<LinkDraft | null>(null);
  const [comment, setComment] = useState<CommentDraft | null>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const placement = useFloatingPlacement(editor, setLink, toolbarRef);
  const apply = (url: string | null) => {
    applyLink(editor, url, link?.selection);
    setLink(null);
  };
  return (
    <Surface
      ref={toolbarRef}
      role="toolbar"
      aria-label={floatingToolbar.label}
      data-editor-floating-toolbar=""
      className="fixed z-50 max-w-[calc(100vw-1rem)] rounded-xl border border-separator bg-overlay p-1 text-overlay-foreground shadow-overlay [backdrop-filter:blur(var(--glass-blur,0px))]"
      style={{
        top: placement?.top ?? 0,
        left: placement?.left ?? 0,
        width: link || comment ? '22rem' : undefined,
        visibility: placement ? undefined : 'hidden',
      }}
      onMouseDown={(event) => {
        if (!link && !comment) event.preventDefault();
      }}
    >
      {comment ? (
        <CommentComposer
          onSubmit={(content) => {
            createCommentThread(editor, {
              content,
              author: commentAuthor,
              selection: comment.selection,
            });
            setComment(null);
          }}
          onCancel={() => {
            setComment(null);
            editor.focus();
          }}
        />
      ) : link ? (
        <LinkInput
          initialUrl={link.url}
          onApply={apply}
          onRemove={() => apply(null)}
          onCancel={() => {
            setLink(null);
            editor.focus();
          }}
        />
      ) : (
        <FloatingToolbarPanel
          onLink={() => {
            setLink({
              selection: captureSelection(editor),
              url: editor.getEditorState().read($readLinkUrl),
            });
          }}
          onComment={
            comments
              ? () => {
                  setLink(null);
                  setComment({ selection: captureSelection(editor) });
                }
              : undefined
          }
        />
      )}
    </Surface>
  );
}
