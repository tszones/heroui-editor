import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import type { BaseSelection, LexicalEditor } from 'lexical';
import { type RefObject, useEffect, useRef, useState } from 'react';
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

/**
 * Where the panel belongs right now. A caret inside the panel means "skip this
 * tick": the user is typing in the link field, not moving the selection.
 */
function readPlacement(
  editor: LexicalEditor,
  panel: HTMLElement | null
): FloatingPlacement | null {
  const read = readSelectionAnchor(editor, panel);
  if (!read) return null;
  return placeFloatingPanel(read.anchor, measurePanel(panel), {
    width: window.innerWidth,
    height: window.innerHeight,
    topInset: read.topInset,
  });
}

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
  const update = (force = false) => {
    if (toolbarRef.current?.contains(document.activeElement)) return;
    onPlacement(readPlacement(editor, toolbarRef.current), force);
  };
  const onSelectionChange = () => update();
  const onResize = () => update(true);

  const unregister = editor.registerUpdateListener(() => update());
  const observer = new ResizeObserver(() => update(true));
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

export function FloatingToolbar() {
  const [editor] = useLexicalComposerContext();
  const [link, setLink] = useState<LinkDraft | null>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const placement = useFloatingPlacement(editor, setLink, toolbarRef);
  const apply = (url: string | null) => {
    applyLink(editor, url, link?.selection);
    setLink(null);
  };

  return (
    <div
      ref={toolbarRef}
      role="toolbar"
      aria-label="Selection formatting"
      className="fixed z-50 max-w-[calc(100vw-1rem)] rounded-lg border border-separator bg-overlay p-1 shadow-overlay"
      style={{
        top: placement?.top ?? 0,
        left: placement?.left ?? 0,
        width: link ? '22rem' : undefined,
        visibility: placement ? undefined : 'hidden',
      }}
      onMouseDown={(event) => {
        if (!link) event.preventDefault();
      }}
    >
      {link ? (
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
        />
      )}
    </div>
  );
}
