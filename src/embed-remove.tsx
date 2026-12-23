import { Button } from '@heroui/react';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import { $getNodeByKey, HISTORY_PUSH_TAG, type NodeKey } from 'lexical';
import { Trash2 } from 'lucide-react';
import { cn } from './cn.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { useEditorComposer } from './use-editor-instance.ts';

/** Removes a link preview. Renders nothing in a read-only document. */
export function EmbedRemoveButton({
  blockKey,
  provider,
  className,
}: {
  blockKey: NodeKey;
  /** Service named to screen readers, such as YouTube. */
  provider: string;
  className?: string;
}) {
  const editor = useEditorComposer();
  const editable = useLexicalEditable();
  const { writing } = useEditorMessages();
  if (!editable) return null;
  return (
    <Button
      isIconOnly
      size="sm"
      variant="ghost"
      aria-label={`${writing.remove} ${provider}`}
      onPress={() =>
        editor.update(() => $getNodeByKey(blockKey)?.remove(), {
          tag: HISTORY_PUSH_TAG,
        })
      }
      className={cn(
        '[@media(pointer:coarse),(pointer:fine)_and_(hover:none)]:size-11',
        className
      )}
    >
      <Trash2 aria-hidden="true" className="size-4" />
    </Button>
  );
}
