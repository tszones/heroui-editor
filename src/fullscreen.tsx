import {
  createContext,
  lazy,
  type ReactNode,
  type RefObject,
  Suspense,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';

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

/**
 * Where the editor renders its own menus: the page, or the frame that covers
 * it. HeroUI overlays need no help, they open above the page by themselves.
 */
export function useOverlayRoot(): HTMLElement | null {
  const root = useContext(OverlayRoot);
  return root ?? (typeof document === 'undefined' ? null : document.body);
}

/**
 * Whether the editor fills the window, and a way to switch. `null` when
 * `Editor` has no `fullscreen` prop.
 */
export function useFullscreen(): FullscreenState | null {
  return useContext(FullscreenContext);
}

// Editors without `fullscreen` never download these.
const Layer = lazy(() => import('./fullscreen-layer.tsx'));
const Button = lazy(() => import('./fullscreen-button.tsx'));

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
  return useContext(FullscreenContext) ? (
    <Suspense>
      <Layer />
    </Suspense>
  ) : null;
}

/** Switches the editor between its place on the page and the whole window. */
export function FullscreenButton() {
  return useContext(FullscreenContext) ? (
    <Suspense fallback={<span className="size-8" />}>
      <Button />
    </Suspense>
  ) : null;
}
