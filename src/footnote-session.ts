import type { LexicalEditor, NodeKey } from 'lexical';

/** State shared by the reference in the text and its panel. */
interface State {
  open: NodeKey | null;
}

function create() {
  let state: State = { open: null };
  const listeners = new Set<() => void>();
  return {
    read: () => state,
    set(patch: Partial<State>) {
      const next = { ...state, ...patch };
      if (next.open === state.open) return;
      state = next;
      for (const listener of [...listeners]) listener();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

const sessions = new WeakMap<LexicalEditor, ReturnType<typeof create>>();

export function footnoteSession(editor: LexicalEditor) {
  const known = sessions.get(editor) ?? create();
  sessions.set(editor, known);
  return known;
}

export function openFootnote(editor: LexicalEditor, key: NodeKey): void {
  if (!editor.isEditable()) return;
  footnoteSession(editor).set({ open: key });
}

export function closeFootnote(editor: LexicalEditor): void {
  footnoteSession(editor).set({ open: null });
}
