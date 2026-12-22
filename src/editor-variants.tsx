import { createContext, type ReactNode, useContext } from 'react';

import {
  defaultEditorVariants,
  type ResolvedVariants,
} from './editor-variant-model.ts';

const EditorVariantsContext = createContext(defaultEditorVariants);

export function EditorVariantsProvider({
  value,
  children,
}: {
  value: ResolvedVariants;
  children: ReactNode;
}) {
  return (
    <EditorVariantsContext.Provider value={value}>
      {children}
    </EditorVariantsContext.Provider>
  );
}

export function useEditorVariants(): ResolvedVariants {
  return useContext(EditorVariantsContext);
}
