import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useCallback, useContext } from 'react';
import { FullscreenContext } from './fullscreen.tsx';
import { fillWindow } from './fullscreen-window.ts';

/** Runs the switch and holds the overlays of an editor that fills the window. */
export default function FullscreenLayer() {
  const [editor] = useLexicalComposerContext();
  const control = useContext(FullscreenContext);
  const action = control?.action;
  const setRoot = control?.setRoot;
  const bind = useCallback(
    (layer: HTMLDivElement | null) => {
      const frame = layer?.closest<HTMLElement>('[data-editor-frame]');
      if (!layer || !frame || !action || !setRoot) return;
      let restore: (() => void) | null = null;
      const leave = () => {
        restore?.();
        restore = null;
        setRoot(null);
      };
      const toggle = () => {
        if (restore) return leave();
        restore = fillWindow({ frame, layer, editor, leave });
        setRoot(layer);
      };
      const onKeyDown = (event: KeyboardEvent) => {
        // Option changes `key` on macOS, so read the physical key.
        const pressed = event.altKey && event.shiftKey && event.code === 'KeyF';
        if (!pressed || event.ctrlKey || event.metaKey) return;
        event.preventDefault();
        toggle();
      };
      action.current = toggle;
      frame.addEventListener('keydown', onKeyDown);
      return () => {
        action.current = null;
        frame.removeEventListener('keydown', onKeyDown);
        restore?.();
      };
    },
    [action, editor, setRoot]
  );
  return <div ref={bind} className="contents" data-editor-overlay-root="" />;
}
