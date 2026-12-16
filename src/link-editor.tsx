import type { BaseSelection, LexicalEditor } from 'lexical';

import { LinkInput } from './link-input.tsx';
import { applyLink } from './link-url.ts';

/** The link row under the toolbar, opened from the link button. */
export function LinkEditor({
  editor,
  url,
  selection,
  onClose,
}: {
  editor: LexicalEditor;
  url: string | null;
  selection: BaseSelection | null;
  onClose: () => void;
}) {
  const apply = (next: string | null) => {
    applyLink(editor, next, selection);
    onClose();
  };
  return (
    <div className="border-t border-separator px-3 py-1.5">
      <LinkInput
        initialUrl={url}
        onApply={apply}
        onRemove={() => apply(null)}
        onCancel={onClose}
      />
    </div>
  );
}
