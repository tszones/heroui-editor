import type { LexicalEditor, NodeKey } from 'lexical';
import {
  type RefObject,
  useCallback,
  useRef,
  useSyncExternalStore,
} from 'react';
import { demandStore } from './demand-store.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { $footnoteNumberOf, footnoteNoteAt } from './footnote-data.ts';
import { footnoteSession, openFootnote } from './footnote-session.ts';

const panel = demandStore(() => import('./footnote-panel.tsx'));

function PanelOnDemand({
  editor,
  nodeKey,
  anchor,
  close,
}: {
  editor: LexicalEditor;
  nodeKey: NodeKey;
  anchor: RefObject<HTMLElement | null>;
  close: () => void;
}) {
  const state = useSyncExternalStore(
    panel.subscribe,
    panel.read,
    panel.readOnServer
  );
  if (!('module' in state)) return null;
  const Panel = state.module.FootnotePanel;
  return (
    <Panel editor={editor} nodeKey={nodeKey} anchor={anchor} close={close} />
  );
}

export function FootnoteRef({
  editor,
  nodeKey,
}: {
  editor: LexicalEditor;
  nodeKey: NodeKey;
}) {
  const { footnote } = useEditorMessages();
  const subscribe = useCallback(
    (notify: () => void) => editor.registerUpdateListener(notify),
    [editor]
  );
  const snapshot = useCallback(() => {
    const note = footnoteNoteAt(editor, nodeKey);
    if (note === null) return JSON.stringify(null);
    const number = editor.getEditorState().read(() => {
      const node = editor.getEditorState()._nodeMap.get(nodeKey);
      return node ? $footnoteNumberOf(node) : 1;
    });
    return JSON.stringify({ note, number });
  }, [editor, nodeKey]);
  const current = JSON.parse(
    useSyncExternalStore(subscribe, snapshot, snapshot)
  ) as { note: string; number: number } | null;
  const session = footnoteSession(editor);
  const openKey = useSyncExternalStore(
    session.subscribe,
    () => session.read().open,
    () => null
  );
  const anchor = useRef<HTMLAnchorElement>(null);
  const isOpen = openKey === nodeKey;
  if (!current) return <></>;
  const note = current.note;
  const number = current.number;
  const label = footnote.ref.replace('{number}', String(number));
  const shown = note.trim();
  const close = () => session.set({ open: null });
  return (
    <>
      <sup
        className="footnote-ref"
        data-footnote={number}
        id={`fnref-${nodeKey}`}
      >
        <a
          ref={anchor}
          href={`#fn-${nodeKey}`}
          aria-label={label}
          aria-expanded={isOpen}
          aria-haspopup="dialog"
          data-note={shown || undefined}
          onClick={(event) => {
            if (!editor.isEditable()) return;
            event.preventDefault();
            if (isOpen) close();
            else openFootnote(editor, nodeKey);
          }}
        >
          {number}
        </a>
      </sup>
      {isOpen ? (
        <PanelOnDemand
          editor={editor}
          nodeKey={nodeKey}
          anchor={anchor}
          close={close}
        />
      ) : null}
    </>
  );
}
