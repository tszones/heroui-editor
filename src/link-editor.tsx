import type { BaseSelection, LexicalEditor } from 'lexical';

import { cn } from './cn.ts';
import { LinkInput } from './link-input.tsx';
import { applyLink } from './link-url.ts';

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
  const apply = (next: string | null) => {
    applyLink(editor, next, selection);
    onClose();
  };
  return (
    <div
      className={cn(
        'border-separator px-3 py-1.5',
        edge === 'bottom' ? 'border-b' : 'border-t'
      )}
    >
      <LinkInput
        initialUrl={url}
        onApply={apply}
        onRemove={() => apply(null)}
        onCancel={onClose}
      />
    </div>
  );
}
