import type { LexicalEditor } from 'lexical';

const claims = new WeakMap<LexicalEditor, Map<string, number>>();

/** A menu of the host answers this character, so the built-in one stays shut. */
export function claimTrigger(editor: LexicalEditor, trigger: string) {
  const counts = claims.get(editor) ?? new Map<string, number>();
  claims.set(editor, counts);
  counts.set(trigger, (counts.get(trigger) ?? 0) + 1);
  return () => {
    const left = (counts.get(trigger) ?? 1) - 1;
    if (left > 0) counts.set(trigger, left);
    else counts.delete(trigger);
  };
}

export function isTriggerClaimed(editor: LexicalEditor, trigger: string) {
  return claims.get(editor)?.has(trigger) ?? false;
}
