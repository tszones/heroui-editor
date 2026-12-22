import {
  $getNodeByKey,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type NodeKey,
  SKIP_DOM_SELECTION_TAG,
} from 'lexical';
import { $isCalloutNode } from './callout-node.ts';
import type { CalloutTone } from './callout-tones.ts';

/** Changes the tone or the icon. An empty icon follows the tone again. */
export function setCallout(
  editor: LexicalEditor,
  key: NodeKey,
  { tone, icon }: { tone?: CalloutTone; icon?: string }
): void {
  if (!editor.isEditable()) return;
  editor.update(
    () => {
      const callout = $getNodeByKey(key);
      if (!$isCalloutNode(callout)) return;
      if (tone !== undefined && tone !== callout.getTone())
        callout.setTone(tone);
      if (icon !== undefined && icon !== callout.getIcon())
        callout.setIcon(icon);
    },
    { tag: [HISTORY_PUSH_TAG, SKIP_DOM_SELECTION_TAG] }
  );
}
