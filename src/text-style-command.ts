import { $patchStyleText } from '@lexical/selection';
import { $isTableSelection } from '@lexical/table';
import {
  $getSelection,
  $isRangeSelection,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
} from 'lexical';
import { ensureSelection } from './ensure-selection.ts';
import { isFormatAllowed } from './format-access.ts';
import type { TextStyleState } from './text-style.ts';

/**
 * Applies inline styles to the selected characters. An empty value removes the
 * property, so the host theme takes over again.
 */
export function setTextStyle(
  editor: LexicalEditor,
  style: Partial<TextStyleState>
): void {
  if (!editor.isEditable()) return;
  const isOff = (id: keyof TextStyleState) =>
    Boolean(style[id]) && !isFormatAllowed(editor, id);
  if ((Object.keys(style) as (keyof TextStyleState)[]).some(isOff)) return;
  ensureSelection(editor);
  editor.update(
    () => {
      const selection = $getSelection();
      if (!$isRangeSelection(selection) && !$isTableSelection(selection))
        return;
      const patch: Record<string, string | null> = {};
      if (style.fontFamily !== undefined)
        patch['font-family'] = style.fontFamily || null;
      if (style.fontSize !== undefined)
        patch['font-size'] = style.fontSize || null;
      if (style.color !== undefined) patch.color = style.color || null;
      if (style.backgroundColor !== undefined) {
        patch['background-color'] = style.backgroundColor || null;
      }
      $patchStyleText(selection, patch);
    },
    { tag: HISTORY_PUSH_TAG }
  );
}
