import type { LexicalEditor } from 'lexical';
import { demandStore } from './demand-store.ts';
import { whenIdle } from './when-idle.ts';
import { whenLoaded } from './when-loaded.ts';

const roles = demandStore(() => import('./accessible-lists.ts'));

/** Roles and names of lists and tables, right after the first paint. */
export function registerAccessibleOnDemand(editor: LexicalEditor): () => void {
  const stopRoot = editor.registerRootListener((root) =>
    root ? whenIdle(roles.warm) : undefined
  );
  const stop = whenLoaded(roles, (part) =>
    part.registerAccessibleLists(editor)
  );
  return () => {
    stopRoot();
    stop();
  };
}
