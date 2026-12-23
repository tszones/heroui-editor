import { COMMAND_PRIORITY_EDITOR, type NodeKey } from 'lexical';
import { useCallback, useState } from 'react';
import { demandPart } from './demand-part.tsx';
import { demandStore } from './demand-store.ts';
import { OPEN_LIST_NUMBERING_COMMAND } from './list-numbering-commands.ts';
import { useEditorComposer } from './use-editor-instance.ts';

// Downloaded when someone opens the settings of a list.
const Panel = demandPart(
  demandStore(() => import('./list-numbering-panel.tsx')),
  (part) => part.default,
  { name: ({ blocks }) => blocks.number, onClose: ({ onClose }) => onClose }
);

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
        <Panel
          key={nodeKey}
          editor={editor}
          nodeKey={nodeKey}
          onClose={() => setNodeKey(null)}
        />
      ) : null}
    </>
  );
}
