import { useCallback, useContext } from 'react';
import { createPortal } from 'react-dom';
import { cn } from './cn.ts';
import { type EditorPanelProps, SlotsContext } from './editor-panel.tsx';
import { registerPanel } from './editor-panel-focus.ts';
import { returnToEditor } from './return-to-editor.ts';
import { useEditorComposer } from './use-editor-instance.ts';
import { useLatest } from './use-latest.ts';

/**
 * A panel of your own inside `Editor`. F6 moves between the text and its
 * panels, Escape goes back to the text.
 */
export function EditorPanel({
  side,
  onClose,
  className,
  ...props
}: EditorPanelProps) {
  const editor = useEditorComposer();
  const slots = useContext(SlotsContext);
  const close = useLatest(onClose);
  const ref = useCallback(
    (panel: HTMLElement | null) => {
      if (!panel) return;
      return registerPanel(editor, panel, () => {
        close.current?.();
        returnToEditor(editor);
      });
    },
    [editor, close]
  );
  const panel = (
    <section
      {...props}
      ref={ref}
      tabIndex={-1}
      data-editor-panel={side}
      className={cn('outline-none', className)}
    />
  );
  if (!slots) return panel;
  const slot = slots[side];
  return slot ? createPortal(panel, slot) : null;
}
