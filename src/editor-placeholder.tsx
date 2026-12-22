import { useLexicalSubscription } from '@lexical/react/useLexicalSubscription';
import { $getRoot, $isParagraphNode, type LexicalEditor } from 'lexical';

import { cn } from './cn.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { useCompactSurface } from './editor-surface.tsx';

function $isEmptyDocument() {
  const root = $getRoot();
  const first = root.getFirstChild();
  return (
    !first ||
    (root.getChildrenSize() === 1 && $isParagraphNode(first) && first.isEmpty())
  );
}

function emptyDocument(editor: LexicalEditor) {
  return {
    initialValueFn: () => editor.getEditorState().read($isEmptyDocument),
    subscribe: (notify: (empty: boolean) => void) =>
      editor.registerUpdateListener(({ editorState }) => {
        notify(editorState.read($isEmptyDocument));
      }),
  };
}

export function EditorPlaceholder({
  text: hostText,
  className,
}: {
  /** Omit for the built-in prompt. An empty string shows nothing. */
  text?: string;
  className?: string;
}) {
  const { writing } = useEditorMessages();
  const text = hostText ?? writing.placeholder;
  const compact = useCompactSurface();
  const isEmpty = useLexicalSubscription(emptyDocument);
  if (!isEmpty || !text) return null;

  return (
    <p
      data-editor-placeholder
      className={cn(
        'pointer-events-none absolute inset-x-0 top-0 text-muted',
        // Takes the place of the text, so classes for the text fit here too.
        '[:where(&)]:ps-8 [:where(&)]:pe-4 [:where(&)]:text-base [:where(&)]:leading-7 sm:[:where(&)]:pe-5',
        compact ? '[:where(&)]:py-2' : '[:where(&)]:py-4',
        className
      )}
    >
      {text}
    </p>
  );
}
