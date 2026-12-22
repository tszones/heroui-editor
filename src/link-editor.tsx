import type { BaseSelection, LexicalEditor } from 'lexical';

import { useState } from 'react';
import { cn } from './cn.ts';
import { LinkInput } from './link-input.tsx';
import { setLink } from './link-url.ts';
import { returnToEditor } from './selection-toolbar-session.ts';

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
  const [opener] = useState(() => document.activeElement);
  const apply = (next: string | null) => {
    setLink(editor, next, { selection });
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
        initialUrl={url}
        onApply={apply}
        onRemove={() => apply(null)}
        onCancel={cancel}
      />
    </div>
  );
}
