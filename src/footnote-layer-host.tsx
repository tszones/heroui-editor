import { $getRoot, $isElementNode, type LexicalNode } from 'lexical';
import { type ComponentType, useCallback, useSyncExternalStore } from 'react';
import { demandStore } from './demand-store.ts';
import { useEditorComposer } from './use-editor-instance.ts';

const layer = demandStore(() => import('./footnote-layer.tsx'));

function hasFootnotes(): boolean {
  let found = false;
  const visit = (node: LexicalNode) => {
    if (node.getType() === 'footnote') found = true;
    else if (!found && $isElementNode(node)) node.getChildren().forEach(visit);
  };
  visit($getRoot());
  return found;
}

function Layer() {
  const state = useSyncExternalStore(
    layer.subscribe,
    layer.read,
    layer.readOnServer
  );
  if (!('module' in state)) return null;
  const Shown = state.module.default as ComponentType;
  return <Shown />;
}

/** Only downloads the footnote view once a document has one. */
export function FootnotesLayerHost() {
  const editor = useEditorComposer();
  const subscribe = useCallback(
    (notify: () => void) => {
      let has = editor.getEditorState().read(hasFootnotes);
      return editor.registerUpdateListener(() => {
        const next = editor.getEditorState().read(hasFootnotes);
        if (next !== has) {
          has = next;
          notify();
        }
      });
    },
    [editor]
  );
  const has = useSyncExternalStore(
    subscribe,
    () => editor.getEditorState().read(hasFootnotes),
    () => false
  );
  return has ? <Layer /> : null;
}
