import { Drawer, Dropdown, Menu, Popover, useLocale } from '@heroui/react';
import type { RefObject } from 'react';
import { announceAction } from './announce.ts';
import {
  type BlockActionMenu,
  type BlockMenuEntry,
  isActionMenu,
} from './block-menu-model.ts';
import { actionSections, entryGroups, MenuRow } from './block-menu-rows.tsx';
import { listClassName, SearchableMenu } from './block-menu-search.tsx';
import { SheetMenu } from './block-menu-sheet.tsx';
import { usePhoneLayout } from './platform.ts';
import { useEditorComposer } from './use-editor-instance.ts';

const panelClassName =
  'flex w-68 max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-xl border border-separator bg-overlay p-0 text-overlay-foreground shadow-overlay [backdrop-filter:blur(var(--glass-blur,0px))] motion-reduce:data-[entering=true]:animate-none motion-reduce:data-[exiting=true]:animate-none';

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
        placement="end top"
        offset={2}
        className={panelClassName}
      >
        <Menu
          aria-label={entry.label}
          className={`${listClassName} max-h-110`}
          onAction={(key) => onAction(String(key))}
        >
          {actionSections(entry.sections)}
        </Menu>
      </Popover.Content>
    </Dropdown.SubmenuTrigger>
  );
}

const labelOf = (menu: BlockMenuEntry[][], id: string) =>
  menu
    .flat()
    .flatMap((entry) =>
      isActionMenu(entry)
        ? entry.sections.flatMap(({ actions }) => actions)
        : entry
    )
    .find((action) => action.id === id)?.label;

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

export interface ActionMenuProps {
  menu: BlockMenuEntry[][];
  label: string;
  /** The handle, or a point under the pointer. */
  anchor: RefObject<HTMLElement | null>;
  isOpen: boolean;
  onAction: (id: string) => void;
  onClose: () => void;
}

/** A searchable menu beside its anchor, or from the bottom on a phone. */
export function ActionMenu({
  menu,
  label,
  anchor,
  isOpen,
  onAction,
  onClose,
}: ActionMenuProps) {
  const editor = useEditorComposer();
  const phone = usePhoneLayout();
  const { direction } = useLocale();
  const onOpenChange = (open: boolean) => {
    if (!open) onClose();
  };
  const run = (id: string) => {
    if (id.startsWith('open:')) return;
    announceAction(editor, labelOf(menu, id) ?? '', () => onAction(id));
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
            dir={direction}
            aria-label={label}
            className="h-[min(27rem,75dvh)] p-0 pb-[env(safe-area-inset-bottom)]"
          >
            <Drawer.Handle className="shrink-0 pt-2 pb-0" />
            <SheetMenu menu={menu} label={label} onAction={run} />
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
        <SearchableMenu autoFocus menu={menu} label={label} onAction={run}>
          {entryGroups(menu, (entry) => (
            <Flyout entry={entry} onAction={run} />
          ))}
        </SearchableMenu>
      </Popover.Dialog>
    </Popover.Content>
  );
}
