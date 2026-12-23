import type { ListNode } from '@lexical/list';
import { $getState, $setState } from 'lexical';
import {
  $isNumbered,
  $listBefore,
  continuedState,
  numberingState,
} from './list-numbering.ts';
import type { ListNumberingChange } from './list-numbering-commands.ts';

export function $setListNumbering(
  list: ListNode,
  { style, start, continued }: ListNumberingChange
): void {
  if (!$isNumbered(list)) return;
  if (style) $setState(list, numberingState, style);
  if (start !== undefined) {
    $setState(list, continuedState, false);
    list.setStart(Math.max(0, Math.trunc(start)));
  }
  if (continued === undefined) return;
  const before = $listBefore(list);
  if (continued && !before) return;
  $setState(list, continuedState, continued);
  if (continued && before)
    $setState(list, numberingState, $getState(before, numberingState));
  if (!continued && start === undefined) list.setStart(1);
}
