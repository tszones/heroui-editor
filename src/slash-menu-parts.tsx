import {
  type ComponentPropsWithoutRef,
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { cn } from './cn.ts';
import { useMenuSurface } from './menu-surface-context.tsx';
import { useOverlayRoot } from './overlay-root.ts';
import { OverlayContext } from './overlay-scope.tsx';
import { hasPointerMoved, rememberPointer } from './resting-pointer.ts';
import { returnToEditor } from './return-to-editor.ts';
import type { SlashMenuPlacement } from './slash-menu-geometry.ts';
import { revealOption, SlashMenuSurface } from './slash-menu-surface.ts';

export interface TriggerMenuPopoverProps
  extends ComponentPropsWithoutRef<'div'> {
  /**
   * At the slash, in the middle of the screen, or along its bottom edge.
   * @default 'caret'
   */
  placement?: SlashMenuPlacement;
  /**
   * Called with 1 or -1 for the right and left arrows when no option is
   * beside the current one, for example to change category.
   */
  onStep?: (step: 1 | -1) => void;
}

/**
 * The slash menu without a look. It sits at the slash or in the middle of the
 * screen and moves the highlight through the options inside it, in whatever
 * layout they have. The text keeps focus. `--slash-menu-height` and
 * `--slash-menu-width` hold the room there is.
 */
export function TriggerMenuPopover({
  placement = 'caret',
  onStep,
  className,
  style,
  onMouseDown,
  onPointerMove,
  ...props
}: TriggerMenuPopoverProps) {
  const { controller, activeOption } = useMenuSurface('TriggerMenuPopover');
  const { container } = useContext(OverlayContext);
  const overlayRoot = useOverlayRoot(controller.editor);
  const options = useRef({ placement, container, onStep });
  useLayoutEffect(() => {
    options.current = { placement, container, onStep };
  });
  const [attach] = useState(() => (element: HTMLDivElement | null) => {
    if (!element) return;
    const surface = new SlashMenuSurface(
      controller.editor,
      element,
      controller.highlightOption,
      () => options.current,
      () => controller.getSnapshot()?.match
    );
    controller.surface = surface;
    controller.panel.current = element;
    const observer = new ResizeObserver(surface.place);
    observer.observe(element);
    surface.place();
    return () => {
      observer.disconnect();
      controller.surface = null;
      controller.panel.current = null;
    };
  });
  useLayoutEffect(() => {
    const { surface } = controller;
    if (!surface) return;
    const active = surface.active();
    // The highlighted option is gone after typing or changing category.
    if (!active) controller.highlightOption(surface.first());
    else if (active.id === activeOption) revealOption(active, surface.element);
  });
  const root =
    container ??
    overlayRoot ??
    (typeof document === 'undefined' ? null : document.body);
  if (!root) return null;
  return createPortal(
    <div
      {...props}
      ref={attach}
      data-editor-slash-popover=""
      className={cn(
        container ? 'absolute' : 'fixed',
        'z-50 max-h-(--slash-menu-height) max-w-(--slash-menu-width)',
        className
      )}
      style={{ ...style, visibility: 'hidden' }}
      onMouseDown={(event) => {
        // Pressing an option must not take the caret out of the text.
        event.preventDefault();
        // What one types goes to the text, also after a press on the menu.
        const root = controller.editor.getRootElement();
        if (root && document.activeElement !== root)
          returnToEditor(controller.editor);
        onMouseDown?.(event);
      }}
      onPointerMove={(event) => {
        rememberPointer(event.nativeEvent);
        onPointerMove?.(event);
      }}
    />,
    root
  );
}

/** Holds the options. Keep a preview or a category list outside it. */
export function TriggerMenuList(props: ComponentPropsWithoutRef<'div'>) {
  const { controller, label } = useMenuSurface('TriggerMenuList');
  return (
    <div
      aria-label={label}
      data-editor-scroll=""
      // The caret stays in the text; this lets a keyboard reach the scroll area.
      tabIndex={0}
      {...props}
      id={controller.id}
      role="listbox"
    />
  );
}

export interface TriggerMenuSectionProps
  extends ComponentPropsWithoutRef<'div'> {
  label: string;
  /** Style of the visible heading. */
  labelClassName?: string;
}

/** Options under a heading. */
export function TriggerMenuSection({
  label,
  labelClassName,
  children,
  ...props
}: TriggerMenuSectionProps) {
  const id = useId();
  return (
    // biome-ignore lint/a11y/useSemanticElements: a listbox takes groups, not fieldsets
    <div {...props} role="group" aria-labelledby={id}>
      <div id={id} role="presentation" className={labelClassName}>
        {label}
      </div>
      {children}
    </div>
  );
}

export interface TriggerMenuOptionProps
  extends ComponentPropsWithoutRef<'div'> {
  item: { id: string };
}

/**
 * One item. `data-active` marks the highlighted one. The same item may appear
 * twice, for example under "Recent" and in its group.
 */
export function TriggerMenuOption({
  item,
  onClick,
  onPointerMove,
  ...props
}: TriggerMenuOptionProps) {
  const { controller, select, activeOption } =
    useMenuSurface('TriggerMenuOption');
  const id = useId();
  const active = activeOption === id;
  return (
    <div
      {...props}
      id={id}
      role="option"
      tabIndex={-1}
      aria-selected={active}
      data-active={active || undefined}
      data-slash-menu-option={item.id}
      onPointerMove={(event) => {
        if (hasPointerMoved(event.nativeEvent))
          controller.highlightOption(event.currentTarget);
        onPointerMove?.(event);
      }}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) select(item.id);
      }}
    />
  );
}
