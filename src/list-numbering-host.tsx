import { COMMAND_PRIORITY_EDITOR, type NodeKey } from 'lexical';
import { lazy, Suspense, useCallback, useState } from 'react';
import { OPEN_LIST_NUMBERING_COMMAND } from './list-numbering.ts';
import { useEditorComposer } from './use-editor-instance.ts';

// Downloaded when someone opens the settings of a list.
const Panel = lazy(() => import('./list-numbering-panel.tsx'));

export function ListNumberingHost() {
  const editor = useEditorComposer();
  const [nodeKey, setNodeKey] = useState<NodeKey | null>(null);
  const listen = useCallback(
    (element: HTMLElement | null) =>
      element
        ? editor.registerCommand(
            OPEN_LIST_NUMBERING_COMMAND,
            (key) => {
              setNodeKey(key);
              return true;
            },
            COMMAND_PRIORITY_EDITOR
          )
        : undefined,
    [editor]
  );
  return (
    <>
      <span ref={listen} hidden />
      {nodeKey ? (
        <Suspense>
          <Panel
            key={nodeKey}
            editor={editor}
            nodeKey={nodeKey}
            onClose={() => setNodeKey(null)}
          />
        </Suspense>
      ) : null}
    </>
  );
}
