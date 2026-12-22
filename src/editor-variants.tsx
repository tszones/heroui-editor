import { createContext, type ReactNode, useContext } from 'react';

import {
  defaultEditorVariants,
  type EditorVariants,
} from './editor-variant-model.ts';
import './editor-overlays.css';
import './editor-variants.css';

const EditorVariantsContext = createContext(defaultEditorVariants);

export function EditorVariantsProvider({
  value,
  children,
}: {
  value: Required<EditorVariants>;
  children: ReactNode;
}) {
  return (
    <EditorVariantsContext.Provider value={value}>
      {children}
    </EditorVariantsContext.Provider>
  );
}

export function useEditorVariants(): Required<EditorVariants> {
  return useContext(EditorVariantsContext);
}
