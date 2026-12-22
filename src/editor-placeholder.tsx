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
        'pointer-events-none absolute inset-x-0 top-0 pe-4 text-base leading-7 text-muted sm:pe-5',
        compact ? 'py-2' : 'py-4',
        'ps-8',
        className
      )}
    >
      {text}
    </p>
  );
}
