import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
  type ComponentPropsWithoutRef,
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { cn } from './cn.ts';
import { registerPanel } from './editor-panel-focus.ts';
import { returnToEditor } from './return-to-editor.ts';
import { useLatest } from './use-latest.ts';

/**
 * Where a panel sits in the editor: a row above or below the text, a column
 * beside it, or free over the text, positioned with `className`.
 */
export type EditorPanelSide = 'top' | 'bottom' | 'start' | 'end' | 'float';

type Slots = Partial<Record<EditorPanelSide, HTMLElement | null>>;

const SlotsContext = createContext<Slots | null>(null);

function Slot({
  side,
  onElement,
}: {
  side: EditorPanelSide;
  onElement: (side: EditorPanelSide, element: HTMLElement | null) => void;
}) {
  const ref = useCallback(
    (element: HTMLElement | null) => onElement(side, element),
    [side, onElement]
  );
  if (side !== 'float')
    return <div ref={ref} data-editor-slot={side} className="contents" />;
  // The inner box is the part of the text one can see.
  return (
    <div className="pointer-events-none absolute inset-0 z-30 has-[>:empty]:hidden">
      <div
        ref={ref}
        data-editor-slot={side}
        className="sticky top-(--editor-view-top) h-full max-h-(--editor-view-height) *:pointer-events-auto"
      />
    </div>
  );
}

/**
 * Lays panels out around the text. The size container exists only while a
 * panel is open, so `@max-2xl/editor:` works in a panel's classes.
 */
export function EditorPanelLayout({
  children,
  head,
  foot,
  render,
}: {
  /** The writing area. */
  children: ReactNode;
  /** Bars above and below it, which stay on the screen. */
  head: ReactNode;
  foot: ReactNode;
  /** Everything that may hold a panel, around the finished rows. */
  render: (rows: ReactNode) => ReactNode;
}) {
  const [slots, setSlots] = useState<Slots>({});
  const onElement = useCallback(
    (side: EditorPanelSide, element: HTMLElement | null) =>
      setSlots((current) =>
        current[side] === element ? current : { ...current, [side]: element }
      ),
    []
  );
  const slot = (side: EditorPanelSide) => (
    <Slot side={side} onElement={onElement} />
  );
  return (
    <SlotsContext.Provider value={slots}>
      {render(
        <>
          <div data-editor-head="">
            {head}
            {slot('top')}
          </div>
          <div className="relative flex min-h-0 min-w-0 flex-1 has-[[data-editor-panel]]:[container:editor/inline-size]">
            {slot('start')}
            {children}
            {slot('end')}
            {slot('float')}
          </div>
          <div data-editor-foot="">
            {slot('bottom')}
            {foot}
          </div>
        </>
      )}
    </SlotsContext.Provider>
  );
}

export interface EditorPanelProps extends ComponentPropsWithoutRef<'section'> {
  side: EditorPanelSide;
  'aria-label': string;
  /** Runs on Escape, before focus goes back to the text. */
  onClose?: () => void;
}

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
  const [editor] = useLexicalComposerContext();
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
