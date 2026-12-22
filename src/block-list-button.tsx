import {
  $isListNode,
  type ListNode,
  type ListType,
  REMOVE_LIST_COMMAND,
} from '@lexical/list';
import type { LexicalCommand } from 'lexical';
import type { LucideIcon } from 'lucide-react';
import { $blockAtSelection, BlockButton } from './block-editor-parts.tsx';
import { useEditorMessages } from './editor-messages.tsx';

export function ListButton({
  type,
  icon,
  insert,
}: {
  type: ListType;
  icon: LucideIcon;
  insert: LexicalCommand<void>;
}) {
  const { blocks } = useEditorMessages();
  const isActive = () =>
    $blockAtSelection<ListNode>($isListNode)?.getListType() === type;
  return (
    <BlockButton
      icon={icon}
      label={blocks[type]}
      isActive={isActive}
      onPress={(editor) =>
        editor.dispatchCommand(
          editor.read(isActive) ? REMOVE_LIST_COMMAND : insert,
          undefined
        )
      }
    />
  );
}
