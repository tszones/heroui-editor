import { useLocale } from '@heroui/react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ReactNode,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import { cn } from './cn.ts';
import { useEditorMessages } from './editor-messages.tsx';
import * as portal from './floating-toolbar-portal.ts';
import { openLink } from './link-command.ts';
import { OverlayContext } from './overlay-scope.tsx';
import { ToolbarField } from './panels-on-demand.tsx';
import { returnToEditor } from './return-to-editor.ts';
import {
  type SelectionToolbarState,
  StateContext,
  selectionTools,
} from './selection-toolbar-context.tsx';
import { SelectionToolbarController } from './selection-toolbar-controller.ts';
import type {
  SelectionToolbarAlign,
  SelectionToolbarPlacement,
} from './selection-toolbar-geometry.ts';
import { moveFocus } from './selection-toolbar-keyboard.ts';
import type {
  SelectionToolbarOptions,
  SelectionToolbarSnapshot,
} from './selection-toolbar-session.ts';
import { useEditorSelector } from './use-editor-selector.ts';

function useController(options: SelectionToolbarOptions) {
  const [editor] = useLexicalComposerContext();
  const [held, setHeld] = useState(
    () => new SelectionToolbarController(editor, options)
  );
  let controller = held;
  if (held.editor !== editor) {
    controller = new SelectionToolbarController(editor, options);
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

function useToolbarState(
  controller: SelectionToolbarController,
  { open, position, availableWidth }: SelectionToolbarSnapshot
): SelectionToolbarState {
  const { editor } = controller;
  const { comments, commentAuthor } = useContext(OverlayContext);
  const kind = useEditorSelector((state) => state.selection.kind);
  const singleBlock = useEditorSelector((state) => state.selection.singleBlock);
  const side = position?.side ?? 'above';
  return useMemo(
    () => ({
      editor,
      isOpen: open,
      side,
      availableWidth,
      can: selectionTools(kind, comments, singleBlock),
      commentAuthor,
      openLink: () => {
        if (!openLink(editor)) controller.show('link');
      },
      openComment: () => controller.show('comment'),
      openSuggestion: () => controller.show('suggest'),
      returnToEditor: () => returnToEditor(editor),
    }),
    [
      editor,
      open,
      side,
      availableWidth,
      kind,
      singleBlock,
      comments,
      commentAuthor,
      controller,
    ]
  );
}

function panelMaxWidth(width: number | undefined, available: number) {
  if (!Number.isFinite(available)) return 'calc(100vw - 1rem)';
  return width ? undefined : available;
}

function panelStyle(snapshot: SelectionToolbarSnapshot): CSSProperties {
  const { open, position, view, availableWidth } = snapshot;
  const { top = 0, left = 0, width, anchorX = 0 } = position ?? {};
  const fieldWidth =
    view === 'tools' ? undefined : `min(28rem, ${availableWidth}px)`;
  const style = {
    top,
    left,
    width: width ?? fieldWidth,
    maxWidth: panelMaxWidth(width, availableWidth),
    visibility: open ? undefined : 'hidden',
    '--selection-x': `${anchorX}px`,
  };
  return style as CSSProperties;
}

export interface SelectionToolbarProps
  extends Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'role' | 'style'> {
  /** Controls, or a function that receives the toolbar state. */
  children?: ReactNode | ((toolbar: SelectionToolbarState) => ReactNode);
  placement?: SelectionToolbarPlacement;
  align?: SelectionToolbarAlign;
}

const motionClassName =
  'duration-150 ease-out motion-reduce:transition-none data-[state=closed]:scale-95 data-[state=closed]:opacity-0 data-[side=above]:origin-bottom data-[side=below]:origin-top';

/**
 * The selection toolbar without a look: it opens for selected text, picks a
 * side, follows the page, handles the keyboard, and swaps in the link and
 * comment fields. Style it with `className` and put any controls inside.
 */
export function SelectionToolbar({
  placement = 'auto',
  align = 'frame',
  className,
  children,
  onKeyDown,
  onMouseDown,
  ...props
}: SelectionToolbarProps) {
  const { keepOpen, container } = useContext(OverlayContext);
  const { controller, editor, snapshot } = useController({
    placement,
    align,
    keepOpen,
    container,
  });
  const { floatingToolbar } = useEditorMessages();
  const { direction } = useLocale();
  const documentRoot = portal.useFloatingToolbarPortalRoot();
  const { open, position, view } = snapshot;
  const field = view !== 'tools';
  const state = useToolbarState(controller, snapshot);
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  const visible = open && position !== null;

  return portal.renderFloatingToolbarPortal(
    container ?? documentRoot,
    <StateContext.Provider value={state}>
      <div
        aria-label={floatingToolbar.label}
        dir={direction}
        {...props}
        ref={controller.attach}
        role="toolbar"
        tabIndex={-1}
        data-editor-floating-toolbar=""
        data-state={visible ? 'open' : 'closed'}
        data-side={state.side}
        data-view={view}
        className={cn(
          container ? 'absolute' : 'fixed',
          'z-50 outline-none',
          motionClassName,
          // Visible at once: a hidden field cannot take the focus.
          open
            ? 'transition-[opacity,scale]'
            : 'transition-[opacity,scale,visibility]',
          className
        )}
        style={panelStyle(snapshot)}
        onMouseDown={(event) => {
          // Pressing a button must not take the selection out of the text.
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
        {field ? (
          <ToolbarField controller={controller} snapshot={snapshot} />
        ) : (
          mounted &&
          (typeof children === 'function' ? children(state) : children)
        )}
      </div>
    </StateContext.Provider>
  );
}
