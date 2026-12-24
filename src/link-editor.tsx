import {
  $isRangeSelection,
  type BaseSelection,
  type LexicalEditor,
} from 'lexical';

import { useState } from 'react';
import { cn } from './cn.ts';
import { setLink } from './link-url.ts';
import { LinkInput } from './panels-on-demand.tsx';
import { returnToEditor } from './return-to-editor.ts';

/** The link row beside the toolbar buttons, opened from the link button. */
export function LinkEditor({
  editor,
  url,
  selection,
  edge = 'top',
  onClose,
}: {
  editor: LexicalEditor;
  url: string | null;
  selection: BaseSelection | null;
  /** Border that separates this row from the toolbar buttons. */
  edge?: 'top' | 'bottom';
  onClose: () => void;
}) {
  const [opener] = useState(() =>
    typeof document === 'undefined' ? null : document.activeElement
  );
  const apply = (next: string | null, title?: string) => {
    // Without selected words the heading gives them.
    const isBare = $isRangeSelection(selection) && selection.isCollapsed();
    if (next && title && isBare && !url)
      void import('./link-edit.ts').then(({ saveLink }) =>
        saveLink(editor, { selection, key: null, text: '' }, next, title)
      );
    else setLink(editor, next, { selection });
    onClose();
    returnToEditor(editor);
  };
  const cancel = () => {
    onClose();
    if (opener instanceof HTMLElement && opener.matches('button'))
      opener.focus({ preventScroll: true });
    else returnToEditor(editor);
  };
  return (
    <div
      data-editor-link-field=""
      className={cn(
        'border-separator px-3 py-1.5',
        edge === 'bottom' ? 'border-b' : 'border-t'
      )}
    >
      <LinkInput
        editor={editor}
        initialUrl={url}
        onApply={apply}
        onRemove={() => apply(null)}
        onCancel={cancel}
      />
    </div>
  );
}
