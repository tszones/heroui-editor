import { Button, Popover, ScrollShadow } from '@heroui/react';
import { ChevronsRight } from 'lucide-react';
import {
  type ComponentPropsWithoutRef,
  createContext,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { flushSync } from 'react-dom';
import { cn } from './cn.ts';
import { useFirstMessages } from './first-messages.tsx';
import { useCoarsePointer, useToolbarFit } from './toolbar-fit.ts';
import { readWriting } from './writing-on-demand.tsx';

interface RowState {
  hidden: ReadonlySet<string>;
  /** The menu renders the same children and shows only what the row does not. */
  isMenu: boolean;
}

const RowContext = createContext<RowState>({
  hidden: new Set(),
  isMenu: false,
});

export interface ToolbarItemProps extends ComponentPropsWithoutRef<'div'> {
  /** Names the item within its row. */
  name: string;
  /**
   * Lower numbers move into the menu first; among equals, the last one does.
   * @default 0
   */
  priority?: number;
}

/** Controls that stay together: all of them in the row, or all in the menu. */
export function ToolbarItem({
  name,
  priority = 0,
  className,
  children,
  ...props
}: ToolbarItemProps) {
  const { hidden, isMenu } = useContext(RowContext);
  const place = { 'data-toolbar-item': name, 'data-priority': priority };
  const isHere = hidden.has(name) === isMenu;
  if (!isHere) return isMenu ? null : <div hidden {...place} />;
  return (
    <div
      {...props}
      {...(isMenu ? undefined : place)}
      className={cn('flex shrink-0 items-center gap-0.5', className)}
    >
      {children}
    </div>
  );
}

/** A line between groups. It leaves together with the groups beside it. */
export function ToolbarSeparator({ className }: { className?: string }) {
  const id = useId();
  const { hidden, isMenu } = useContext(RowContext);
  if (isMenu) return null;
  return (
    <span
      aria-hidden="true"
      hidden={hidden.has(id)}
      data-toolbar-item={id}
      className={cn('h-5 w-px shrink-0 bg-separator', className)}
    />
  );
}

/** Keeps the keyboard where it was when its button leaves the row or returns. */
function useKeepFocus(
  row: RefObject<HTMLDivElement | null>,
  hidden: ReadonlySet<string>
) {
  const hadFocus = useRef(false);
  useLayoutEffect(() => {
    const element = row.current;
    if (!element) return;
    const enter = () => {
      hadFocus.current = true;
    };
    const leave = ({ target }: FocusEvent) => {
      // Removing a focused button also blurs it. Only a real move counts.
      queueMicrotask(() => {
        if (target instanceof Node && target.isConnected)
          hadFocus.current = element.contains(document.activeElement);
      });
    };
    element.addEventListener('focusin', enter);
    element.addEventListener('focusout', leave);
    return () => {
      element.removeEventListener('focusin', enter);
      element.removeEventListener('focusout', leave);
    };
  }, [row]);
  useLayoutEffect(() => {
    const element = row.current;
    if (!element || !hadFocus.current) return;
    if (document.activeElement !== document.body) return;
    const targets = element.querySelectorAll<HTMLElement>(
      hidden.size
        ? '[data-toolbar-more]'
        : '[data-toolbar-item] button:not(:disabled)'
    );
    targets[targets.length - 1]?.focus({ preventScroll: true });
  }, [hidden, row]);
}

/** A toggle can be pressed again and a menu needs its button. The rest is done. */
function isFinished(target: EventTarget, menu: HTMLElement) {
  const button = target instanceof Element ? target.closest('button') : null;
  return (
    button !== null &&
    menu.contains(button) &&
    !button.matches('[aria-pressed], [aria-haspopup]')
  );
}

function MoreMenu({ children }: { children: ReactNode }) {
  const { toolbar } = useFirstMessages();
  const [isOpen, setOpen] = useState(false);
  const [isPressed, setPressed] = useState(false);
  // Without animations the menu would leave at once, and its button with it.
  const close = () => {
    flushSync(() => {
      setOpen(false);
      setPressed(true);
    });
    setTimeout(() => setPressed(false), 100);
  };
  // Closes just before the press counts: the menu then no longer holds the
  // focus when find or link take it. A button hears the key on the document,
  // so this has to listen there too, and first.
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    readWriting()?.moveInToolbar(event);
    const isPress = event.key === 'Enter' || event.key === ' ';
    if (isPress && isFinished(event.target, event.currentTarget))
      document.addEventListener('keyup', close, { capture: true, once: true });
  };
  return (
    <Popover isOpen={isOpen} onOpenChange={setOpen}>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={toolbar.more}
        data-toolbar-more=""
        className="ms-auto size-8 min-w-8 shrink-0 rounded-md"
      >
        <ChevronsRight aria-hidden="true" className="size-4 rtl:-scale-x-100" />
      </Button>
      <Popover.Content
        data-editor-overlay=""
        placement="bottom end"
        isExiting={isPressed}
      >
        <Popover.Dialog aria-label={toolbar.more} className="p-1.5">
          <div
            data-toolbar-menu=""
            className="flex max-w-80 flex-wrap items-center gap-1"
            onKeyDownCapture={onKeyDown}
            onPointerUpCapture={(event) => {
              if (!isFinished(event.target, event.currentTarget)) return;
              // The click comes after the menu is closed. A dialog around the
              // editor would take it for one outside, and stop it.
              event.currentTarget.dataset.reactAriaTopLayer = '';
              close();
            }}
          >
            {children}
          </div>
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}

/**
 * One row of `ToolbarItem`s that never gets a scroll bar. With a mouse, what
 * does not fit moves into a menu at the end. On a touch screen the row swipes
 * and its edges fade.
 */
export function ToolbarRow({
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<'div'>) {
  const row = useRef<HTMLDivElement>(null);
  const swipes = useCoarsePointer();
  const hidden = useToolbarFit(row, !swipes);
  useKeepFocus(row, hidden);
  const [rowValue, menuValue] = useMemo(
    () => [{ hidden, isMenu: false }, { hidden, isMenu: true }] as const,
    [hidden]
  );
  const look = cn('flex w-full min-w-0 flex-nowrap items-center', className);
  if (swipes)
    return (
      <ScrollShadow
        {...props}
        ref={row}
        hideScrollBar
        orientation="horizontal"
        size={24}
        className={cn(look, 'overflow-x-auto overscroll-x-contain')}
      >
        {children}
      </ScrollShadow>
    );
  return (
    <div {...props} ref={row} className={cn(look, 'overflow-x-clip')}>
      <RowContext.Provider value={rowValue}>
        {children}
      </RowContext.Provider>
      {hidden.size ? (
        <MoreMenu>
          <RowContext.Provider value={menuValue}>
            {children}
          </RowContext.Provider>
        </MoreMenu>
      ) : null}
    </div>
  );
}
