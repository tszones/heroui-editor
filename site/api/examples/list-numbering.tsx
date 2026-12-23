import {
  $getListNumbering,
  $setListNumbering,
  type ListNumbering,
  type ListNumberingChange,
  type ListNumberingInfo,
  openListNumbering,
  setListNumbering,
} from 'heroui-editor';
import { $getRoot, $isListNode, type NodeKey } from 'heroui-editor/runtime';
import { editor, show } from './your-app.ts';

// #region setListNumbering ListNumberingChange
const change: ListNumberingChange = { style: 'A', start: 3 };
export const countFromC = (list: NodeKey) =>
  setListNumbering(editor, list, change);
// #endregion

// #region openListNumbering
export const askForNumbers = (list: NodeKey) =>
  openListNumbering(editor, list) || show('This editor is read-only.');
// #endregion

// #region ListNumbering
export const roman: ListNumbering[] = ['I', 'i'];
// #endregion

// #region $getListNumbering ListNumberingInfo
editor.read(() => {
  for (const list of $getRoot().getChildren().filter($isListNode)) {
    const { style, start }: ListNumberingInfo = $getListNumbering(list);
    show(`Counts in ${style} from ${start}`);
  }
});
// #endregion

// #region $setListNumbering
editor.update(() => {
  const [, second] = $getRoot().getChildren().filter($isListNode);
  if (second) $setListNumbering(second, { continued: true });
});
// #endregion
