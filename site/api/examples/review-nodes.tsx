import type { CommentThread } from 'heroui-editor';
import {
  $createCommentMarkNode,
  $createSuggestionBlockNode,
  $createSuggestionMarkNode,
  $isCommentMarkNode,
  $isSuggestionBlockNode,
  $isSuggestionMarkNode,
  type CommentMarkNode,
  type SuggestionBlockData,
  type SuggestionBlockNode,
  type SuggestionMarkData,
  type SuggestionMarkNode,
} from 'heroui-editor';
import { $createTextNode, $getRoot, $insertNodes } from 'heroui-editor/runtime';
import { editor, show } from './your-app.ts';

export function createMarks(thread: CommentThread) {
  // #region $createCommentMarkNode $isCommentMarkNode CommentMarkNode SerializedCommentMarkNode
  editor.update(() => {
    const mark: CommentMarkNode = $createCommentMarkNode(thread);
    $insertNodes([mark.append($createTextNode('this sentence'))]);
    if ($isCommentMarkNode(mark)) show(mark.getThread().comments);
  });
  // #endregion
  // #region $createSuggestionMarkNode $isSuggestionMarkNode SuggestionMarkNode SuggestionMarkData SerializedSuggestionMarkNode
  const added: SuggestionMarkData = {
    id: 's1',
    change: 'insert',
    scope: 'text',
    role: 'insert',
  };
  editor.update(() => {
    const mark: SuggestionMarkNode = $createSuggestionMarkNode(added);
    $insertNodes([mark.append($createTextNode('new words'))]);
    if ($isSuggestionMarkNode(mark)) show(mark.getSuggestionId());
  });
  // #endregion
  // #region $createSuggestionBlockNode $isSuggestionBlockNode SuggestionBlockNode SuggestionBlockData SerializedSuggestionBlockNode
  const block: SuggestionBlockData = {
    id: 's2',
    change: 'insert',
    blockType: 'paragraph',
  };
  editor.update(() => {
    const added: SuggestionBlockNode = $createSuggestionBlockNode(block);
    $getRoot().append(added.append($createTextNode('A new paragraph')));
    if ($isSuggestionBlockNode(added)) show(added.getBlockType());
  });
  // #endregion
}
