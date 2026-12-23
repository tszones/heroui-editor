import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ReactNode,
  useContext,
  useState,
  useSyncExternalStore,
} from 'react';
import { cn } from './cn.ts';
import { useEditorMessages } from './editor-messages.tsx';
import {
  renderFloatingToolbarPortal,
  useDockYielding,
} from './floating-toolbar-portal.ts';
import {
  type ImageToolbarState,
  ImageToolbarStateContext,
} from './image-toolbar-context.ts';
import { ImageToolbarController } from './image-toolbar-controller.ts';
import { ImageToolbarField } from './image-toolbar-field.tsx';
import type {
  ImageToolbarOptions,
  ImageToolbarPlacement,
  ImageToolbarSnapshot,
} from './image-toolbar-session.ts';
import { useImageToolbarState } from './image-toolbar-state.ts';
import { useOverlayRoot } from './overlay-root.ts';
import { OverlayContext } from './overlay-scope.tsx';
import { returnToEditor } from './return-to-editor.ts';
import type { SelectionToolbarAlign } from './selection-toolbar-geometry.ts';
import { moveFocus } from './selection-toolbar-keyboard.ts';
import { useEditorComposer } from './use-editor-instance.ts';

function useController(options: ImageToolbarOptions) {
  const editor = useEditorComposer();
  const [held, setHeld] = useState(
    () => new ImageToolbarController(editor, options)
  );
  let controller = held;
  if (held.editor !== editor) {
    controller = new ImageToolbarController(editor, options);
    setHeld(controller);
  }
  const snapshot = useSyncExternalStore(
    controller.subscribe,
    controller.getSnapshot,
    controller.getServerSnapshot
  );
  controller.configure(options);
  return { controller, editor, snapshot };
}

function panelStyle(snapshot: ImageToolbarSnapshot): CSSProperties {
  const { open, position, view, availableWidth } = snapshot;
  const { top = 0, left = 0, width } = position ?? {};
  const field =
    view === 'tools' ? undefined : `min(24rem, ${availableWidth}px)`;
  return {
    top,
    left,
    width: width ?? field,
    maxWidth: Number.isFinite(availableWidth)
      ? availableWidth
      : 'calc(100vw - 1rem)',
    visibility: open && position ? undefined : 'hidden',
  };
}

export type { ImageToolbarPlacement };

export interface ImageToolbarProps
  extends Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'role' | 'style'> {
  /** Controls, or a function that receives the toolbar state. */
  children?: ReactNode | ((toolbar: ImageToolbarState) => ReactNode);
  /**
   * `inside` is a top corner of the picture. Small ones get it outside.
   * @default 'auto'
   */
  placement?: ImageToolbarPlacement;
  /** @default 'center' */
  align?: SelectionToolbarAlign;
}

const motionClassName =
  'transition-[opacity,scale,visibility] duration-150 ease-out motion-reduce:transition-none data-[state=closed]:scale-95 data-[state=closed]:opacity-0 data-[side=above]:origin-bottom data-[side=below]:origin-top';

/**
 * The image toolbar without a look: it opens for a selected image, stays next
 * to it, steps aside while the image is resized, handles the keyboard, and
 * swaps in the alt text, link and replace fields. Style it with `className`
 * and put any controls inside.
 */
export function ImageToolbar({
  placement = 'auto',
  align = 'center',
  className,
  children,
  onKeyDown,
  onMouseDown,
  ...props
}: ImageToolbarProps) {
  const { keepOpen, container } = useContext(OverlayContext);
  const { controller, editor, snapshot } = useController({
    placement,
    align,
    keepOpen,
    container,
  });
  const { image } = useEditorMessages();
  const documentRoot = useOverlayRoot(editor);
  const state = useImageToolbarState(controller, snapshot);
  const { open, position, view } = snapshot;
  const field = view !== 'tools';
  const visible = open && position !== null;
  useDockYielding(visible);

  return renderFloatingToolbarPortal(
    container ?? documentRoot,
    <ImageToolbarStateContext.Provider value={state}>
      <div
        aria-label={image.toolbar}
        {...props}
        ref={controller.attach}
        role="toolbar"
        tabIndex={-1}
        data-editor-floating-toolbar=""
        data-editor-image-toolbar=""
        data-state={visible ? 'open' : 'closed'}
        data-side={position?.side ?? 'above'}
        data-view={view}
        className={cn(
          container ? 'absolute' : 'fixed',
          'z-50 outline-none',
          motionClassName,
          className
        )}
        style={panelStyle(snapshot)}
        onMouseDown={(event) => {
          // Pressing a button must not take the selection off the image.
          if (!(event.target instanceof HTMLInputElement))
            event.preventDefault();
          onMouseDown?.(event);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || field) return;
          const leaves = event.key === 'Escape' || event.key === 'Tab';
          if (leaves) returnToEditor(editor);
          if (leaves || moveFocus(event.currentTarget, event.nativeEvent)) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
      >
        {state && field ? <ImageToolbarField view={view} /> : null}
        {state && !field
          ? typeof children === 'function'
            ? children(state)
            : children
          : null}
      </div>
    </ImageToolbarStateContext.Provider>
  );
}
