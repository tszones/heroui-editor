import { LexicalExtensionComposer } from '@lexical/react/LexicalExtensionComposer';
import type { AnyLexicalExtension } from 'lexical';
import type { ReactNode, RefObject } from 'react';
import { useEditorLife } from './editor-lifecycle.ts';
import type { OpenedEditor } from './rebuilt-check.ts';

/** The composer of Lexical, for an editor that React may hide for a while. */
export function EditorComposer({
  extension,
  opened,
  children,
}: {
  extension: AnyLexicalExtension;
  opened: RefObject<OpenedEditor>;
  children: ReactNode;
}) {
  const life = useEditorLife(opened);
  return (
    <LexicalExtensionComposer
      key={life}
      extension={extension}
      contentEditable={null}
    >
      {children}
    </LexicalExtensionComposer>
  );
}
