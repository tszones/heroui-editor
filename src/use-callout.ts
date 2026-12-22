import { $getNodeByKey, type NodeKey } from 'lexical';
import { useSyncExternalStore } from 'react';
import { type CalloutIconName, calloutIconName } from './callout-icons.ts';
import { $isCalloutNode } from './callout-node.ts';
import { type CalloutTone, calloutTones } from './callout-tones.ts';
import { useEditorComposer } from './use-editor-instance.ts';

/** Tone and icon of a callout, kept up to date. */
export function useCallout(blockKey: NodeKey): {
  tone: CalloutTone;
  icon: CalloutIconName | null;
} {
  const editor = useEditorComposer();
  const read = () =>
    editor.getEditorState().read(() => {
      const node = $getNodeByKey(blockKey);
      return $isCalloutNode(node) ? `${node.getTone()} ${node.getIcon()}` : '';
    });
  const [tone, icon = ''] = useSyncExternalStore(
    (notify) => editor.registerUpdateListener(notify),
    read,
    read
  ).split(' ');
  const known = calloutTones.find((item) => item === tone) ?? 'info';
  return { tone: known, icon: calloutIconName(known, icon) };
}
