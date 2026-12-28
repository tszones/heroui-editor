import { createContext, useContext } from 'react';

// Reading the presentation must never start a stylesheet or bundle download.
export type Library = 'hero' | 'shadcn';
export const LibraryContext = createContext<Library>('hero');
export const useLibrary = () => useContext(LibraryContext);
