import type { LexicalEditor } from 'lexical';
import {
  createContext,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { demandPart } from './demand-part.tsx';
import { demandStore } from './demand-store.ts';

export interface FullscreenState {
  isFullscreen: boolean;
  toggle: () => void;
}

interface FullscreenControl extends FullscreenState {
  /** Filled by the layer, which does the work and loads on its own. */
  action: RefObject<(() => void) | null>;
  /** The editor's own menus go in here while it covers the page. */
  setRoot: (root: HTMLElement | null) => void;
}

export const FullscreenContext = createContext<FullscreenControl | null>(null);
const OverlayRoot = createContext<HTMLElement | null>(null);

const dialogs = 'dialog, [role="dialog"], [role="alertdialog"]';

/**
 * Where the editor renders its own menus: the page, the dialog around the
 * editor, or the frame that covers the page. A modal dialog covers the rest of
 * the page and turns it off. HeroUI overlays need no help, they open above all
 * by themselves. On the server and while the page starts it is null.
 */
export function useOverlayRoot(editor: LexicalEditor): HTMLElement | null {
  const root = useContext(OverlayRoot);
  const subscribe = useCallback(
    (notify: () => void) => editor.registerRootListener(() => notify()),
    [editor]
  );
  const around = useSyncExternalStore(
    subscribe,
    () =>
      editor.getRootElement()?.closest<HTMLElement>(dialogs) ?? document.body,
    () => null
  );
  return around && (root ?? around);
}

/**
 * Whether the editor fills the window, and a way to switch. `null` when
 * `Editor` has no `fullscreen` prop.
 */
export function useFullscreen(): FullscreenState | null {
  return useContext(FullscreenContext);
}

// Editors without `fullscreen` never download these.
const Layer = demandPart(
  demandStore(() => import('./fullscreen-layer.tsx')),
  (part) => part.default,
  { quiet: true }
);
const Button = demandPart(
  demandStore(() => import('./fullscreen-button.tsx')),
  (part) => part.default,
  {
    name: ({ commands }) => commands.fullscreen,
    placeholder: () => <span className="size-8" />,
  }
);

export function FullscreenProvider({ children }: { children: ReactNode }) {
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const action = useRef<(() => void) | null>(null);
  const control = useMemo(
    () => ({
      isFullscreen: root !== null,
      toggle: () => action.current?.(),
      action,
      setRoot,
    }),
    [root]
  );
  return (
    <FullscreenContext.Provider value={control}>
      <OverlayRoot.Provider value={root}>{children}</OverlayRoot.Provider>
    </FullscreenContext.Provider>
  );
}

/** Last inside the frame, so overlays paint above the document. */
export function FullscreenLayer() {
  return useContext(FullscreenContext) ? <Layer /> : null;
}

/** Switches the editor between its place on the page and the whole window. */
export function FullscreenButton() {
  return useContext(FullscreenContext) ? <Button /> : null;
}
