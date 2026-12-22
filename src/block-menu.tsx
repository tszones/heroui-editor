import { Drawer, Dropdown, Menu, Popover } from '@heroui/react';
import type { BaseSelection } from 'lexical';
import type { RefObject } from 'react';
import type { BlockActionMenu } from './block-menu-model.ts';
import { actionSections, entryGroups, MenuRow } from './block-menu-rows.tsx';
import { listClassName, SearchableMenu } from './block-menu-search.tsx';
import { SheetMenu } from './block-menu-sheet.tsx';
import type { BlockActionTarget } from './block-run.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { usePhoneLayout } from './platform.ts';
import { useBlockMenu } from './use-block-menu.ts';

const panelClassName =
  'flex w-60 max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-xl border border-separator bg-overlay p-0 text-overlay-foreground shadow-overlay [backdrop-filter:blur(var(--glass-blur,0px))] motion-reduce:data-[entering=true]:animate-none motion-reduce:data-[exiting=true]:animate-none';

function Flyout({
  entry,
  onAction,
}: {
  entry: BlockActionMenu;
  onAction: (id: string) => void;
}) {
  return (
    <Dropdown.SubmenuTrigger>
      <MenuRow entry={entry} />
      <Popover.Content
        data-editor-overlay=""
        placement="right top"
        offset={2}
        className={panelClassName}
      >
        <Menu
          aria-label={entry.label}
          className={`${listClassName} max-h-110`}
          onAction={(key) => onAction(String(key))}
        >
          {actionSections(entry.sections, entry.label)}
        </Menu>
      </Popover.Content>
    </Dropdown.SubmenuTrigger>
  );
}

/**
 * A menu can open right under a resting pointer. Only a move counts as
 * pointing, or a submenu would open by itself and take the focus.
 */
function ignoreRestingPointer(menu: HTMLElement | null) {
  if (!menu) return;
  const events = new AbortController();
  const options = { capture: true, signal: events.signal };
  // React tells an enter from the `out` of the element that was left.
  const stop = (event: MouseEvent) => {
    const entered =
      event.type === 'pointerout' ? event.relatedTarget : event.target;
    if (entered instanceof Node && menu.contains(entered))
      event.stopPropagation();
  };
  window.addEventListener('pointerout', stop, options);
  window.addEventListener('pointerover', stop, options);
  window.addEventListener(
    'pointermove',
    (event) => {
      events.abort();
      const { target } = event;
      // The row under the pointer missed that it was entered.
      if (target instanceof Element && menu.contains(target))
        target.dispatchEvent(new PointerEvent('pointerover', event));
    },
    options
  );
  return () => events.abort();
}

export interface BlockMenuProps {
  target: Pick<BlockActionTarget, 'keys' | 'link'>;
  /** The handle, or a point under the pointer. */
  anchor: RefObject<HTMLElement | null>;
  isOpen: boolean;
  onImage: (selection: BaseSelection | null) => void;
  /** Called with the action that ran, or without one when dismissed. */
  onClose: (action?: string) => void;
}

/** Menu for whole blocks: beside its anchor, or from the bottom on a phone. */
export function BlockMenu({
  target,
  anchor,
  isOpen,
  onImage,
  onClose,
}: BlockMenuProps) {
  const { writing } = useEditorMessages();
  const { menu, run } = useBlockMenu(target, onImage);
  const phone = usePhoneLayout();
  const label = writing.blockActions;
  const onOpenChange = (open: boolean) => {
    if (!open) onClose();
  };
  const onAction = (id: string) => {
    if (id.startsWith('open:')) return;
    run(id);
    onClose(id);
  };
  if (phone)
    return (
      <Drawer.Backdrop
        isOpen={isOpen}
        onOpenChange={onOpenChange}
        data-editor-overlay=""
      >
        <Drawer.Content placement="bottom">
          <Drawer.Dialog
            aria-label={label}
            className="h-[min(27rem,75dvh)] p-0 pb-[env(safe-area-inset-bottom)]"
          >
            <Drawer.Handle className="shrink-0 pt-2 pb-0" />
            <SheetMenu menu={menu} label={label} onAction={onAction} />
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
    );
  return (
    <Popover.Content
      data-editor-overlay=""
      triggerRef={anchor}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      placement="bottom start"
      offset={4}
      className={panelClassName}
    >
      <Popover.Dialog
        ref={ignoreRestingPointer}
        aria-label={label}
        // A limit on the popover itself would keep it from opening upwards.
        className="flex max-h-115 min-h-0 flex-1 flex-col p-0"
      >
        <SearchableMenu autoFocus menu={menu} label={label} onAction={onAction}>
          {entryGroups(menu, label, (entry) => (
            <Flyout entry={entry} onAction={onAction} />
          ))}
        </SearchableMenu>
      </Popover.Dialog>
    </Popover.Content>
  );
}
