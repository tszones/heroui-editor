import { useLexicalSubscription } from '@lexical/react/useLexicalSubscription';
import { $getRoot, $isParagraphNode, type LexicalEditor } from 'lexical';

import { cn } from './cn.ts';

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
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const isEmpty = useLexicalSubscription(emptyDocument);
  if (!isEmpty || !text) return null;

  return (
    <p
      data-editor-placeholder
      className={cn(
        'pointer-events-none absolute inset-x-0 top-0 py-4 pe-4 text-base leading-7 text-muted sm:pe-5',
        'ps-8',
        className
      )}
    >
      {text}
    </p>
  );
}
