import { $isCodeNode } from '@lexical/code';
import { useLexicalSubscription } from '@lexical/react/useLexicalSubscription';
import type { LexicalEditor, NodeKey } from 'lexical';
import { $getNodeByKey } from 'lexical';
import { useCallback } from 'react';

import { DiagramPreview } from './diagram-preview.tsx';
import { useEditorMessages } from './editor-messages.tsx';

/** Typing settles before a diagram is parsed; Mermaid is not a keystroke cost. */
const settleDelay = 350;

function readSource(editor: LexicalEditor, blockKey: NodeKey): string {
  return editor.getEditorState().read(() => {
    const node = $getNodeByKey(blockKey);
    return $isCodeNode(node) ? node.getTextContent() : '';
  });
}

function mermaidSource(editor: LexicalEditor, blockKey: NodeKey) {
  return {
    initialValueFn: () => readSource(editor, blockKey),
    subscribe: (notify: (value: string) => void) =>
      editor.registerUpdateListener(({ editorState }) => {
        notify(
          editorState.read(() => {
            const node = $getNodeByKey(blockKey);
            return $isCodeNode(node) ? node.getTextContent() : '';
          })
        );
      }),
  };
}

/** The diagram under a `mermaid` code block. The source above it stays editable. */
export function MermaidPreview({ blockKey }: { blockKey: NodeKey }) {
  const source = useLexicalSubscription(
    useCallback(
      (editor: LexicalEditor) => mermaidSource(editor, blockKey),
      [blockKey]
    )
  );
  const { commands } = useEditorMessages();
  return (
    <DiagramPreview
      source={source}
      label={commands.diagram}
      errorLabel={commands.diagramError}
      delay={settleDelay}
    />
  );
}
