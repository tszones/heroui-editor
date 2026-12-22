import { createContext, type ReactNode, useContext } from 'react';

const CompactSurfaceContext = createContext(false);

/** Shares the compact frame with chrome rendered inside it, such as the placeholder. */
export function CompactSurfaceProvider({
  compact,
  children,
}: {
  compact: boolean;
  children: ReactNode;
}) {
  return (
    <CompactSurfaceContext.Provider value={compact}>
      {children}
    </CompactSurfaceContext.Provider>
  );
}

export function useCompactSurface() {
  return useContext(CompactSurfaceContext);
}
