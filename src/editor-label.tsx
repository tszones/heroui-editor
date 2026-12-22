import { createContext, type ReactNode, useContext } from 'react';

const EditorLabelContext = createContext<string | undefined>(undefined);

/** Give editors inside a repeated demo a distinct accessible name. */
export function EditorLabelProvider({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <EditorLabelContext.Provider value={label}>
      {children}
    </EditorLabelContext.Provider>
  );
}

export function useEditorLabelContext() {
  return useContext(EditorLabelContext);
}
