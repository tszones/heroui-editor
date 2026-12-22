import { $getNodeByKey, type NodeKey } from 'lexical';
import { useContext, useSyncExternalStore } from 'react';
import { HostWrapContext } from './block-style-context.tsx';
import type { BlockSwitch } from './block-style-model.ts';
import { $readSideHeader } from './table-side-header.ts';
import { useBlockLook } from './use-block-look.ts';
import { useEditorComposer } from './use-editor-instance.ts';

/** Position of every switch, with the host's value where nobody changed it. */
export function useBlockOptions(
  blockKey: NodeKey
): Record<BlockSwitch, boolean> {
  const editor = useEditorComposer();
  const { options } = useBlockLook(blockKey);
  const hostWrap = useContext(HostWrapContext);
  const readSideHeader = () =>
    editor.getEditorState().read(() => {
      const node = $getNodeByKey(blockKey);
      return node ? $readSideHeader(node) : false;
    });
  const sideHeader = useSyncExternalStore(
    (notify) => editor.registerUpdateListener(notify),
    readSideHeader,
    readSideHeader
  );
  return {
    sideHeader,
    totals: options.totals ?? false,
    compact: options.compact ?? false,
    wrap: options.wrap ?? hostWrap,
    lineNumbers: options.lineNumbers ?? false,
    fold: options.fold ?? false,
  };
}
