import { createContext, useContext, type ReactNode } from 'react';

/**
 * A static first screen a host can paint inside the document surface before
 * the editor's own blocks arrive. Server rendering uses it so the document is
 * the largest paint from the first frame instead of a blank canvas.
 */
const EditorInitialContent = createContext<ReactNode>(null);

export const EditorInitialContentProvider = EditorInitialContent.Provider;

export function useEditorInitialContent(): ReactNode {
  return useContext(EditorInitialContent);
}
