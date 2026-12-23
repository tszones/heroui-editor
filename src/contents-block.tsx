import { type ReactNode, useSyncExternalStore } from 'react';
import type { BlockViewProps } from './define-block.ts';
import type {
  ContentsDefinition,
  ContentsViewProps,
} from './define-contents.ts';
import { demandStore } from './demand-store.ts';

/** The half that knows the editor. Pages that only show documents skip it. */
const inEditor = demandStore(() => import('./contents-in-editor.tsx'));

/** For tests that look at the list in the same tick. */
export const loadContents = inEditor.start;

export type ContentsBlockProps = BlockViewProps<object> & {
  definition: ContentsDefinition;
};

/** Its own component, so that the view may use hooks. */
export function GuardedContents({
  definition,
  ...props
}: ContentsViewProps<object> & {
  definition: ContentsDefinition;
}): ReactNode {
  return definition.contents.View(props);
}

/** The block in the editor. Its lines come with the rest of the editor. */
export function ContentsBlock(props: ContentsBlockProps): ReactNode {
  const state = useSyncExternalStore(
    inEditor.subscribe,
    inEditor.read,
    inEditor.readOnServer
  );
  if ('module' in state) return <state.module.ContentsInEditor {...props} />;
  return <div className="min-h-10" />;
}
