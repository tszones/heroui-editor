import type { LexicalEditor, NodeKey } from 'lexical';

interface State {
  /** Whose panel is open. One at a time. */
  open: NodeKey | null;
  /** Selected as a whole, by the arrow keys or Backspace. */
  selected: NodeKey | null;
}

function createSession() {
  let state: State = { open: null, selected: null };
  const listeners = new Set<() => void>();
  return {
    read: () => state,
    set(patch: Partial<State>) {
      const next = { ...state, ...patch };
      if (next.open === state.open && next.selected === state.selected) return;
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

const sessions = new WeakMap<LexicalEditor, ReturnType<typeof createSession>>();

export function inlineSession(editor: LexicalEditor) {
  const session = sessions.get(editor) ?? createSession();
  sessions.set(editor, session);
  return session;
}
