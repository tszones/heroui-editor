import { $isListItemNode, $isListNode } from '@lexical/list';
import { $getRoot, $isElementNode, type LexicalNode } from 'lexical';
import { useEditorValue } from './block-editor-parts.tsx';

export interface TaskProgressState {
  done: number;
  /** 0 while the document has no checklist. */
  total: number;
}

/** One value for the whole document, so nothing renders while it stays. */
function $readTasks(): string {
  let done = 0;
  let total = 0;
  const visit = (node: LexicalNode) => {
    if (!$isElementNode(node)) return;
    const isTasks = $isListNode(node) && node.getListType() === 'check';
    for (const child of node.getChildren()) {
      // An item that only holds a deeper list is not a task.
      if (
        isTasks &&
        $isListItemNode(child) &&
        !$isListNode(child.getFirstChild())
      ) {
        total += 1;
        if (child.getChecked()) done += 1;
      }
      visit(child);
    }
  };
  visit($getRoot());
  return `${done}/${total}`;
}

/** How many checklist items of the document are done. */
export function useTaskProgress(): TaskProgressState {
  const [done, total] = useEditorValue($readTasks).split('/').map(Number);
  return { done, total };
}
