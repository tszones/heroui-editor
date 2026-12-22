import {
  EditorToggleButton,
  SelectionLinkButton,
  SelectionToolbar,
} from 'heroui-editor';
import { Bold, Italic } from 'lucide-react';
import { type ReactNode, type SyntheticEvent, useState } from 'react';

/** The toolbar handles Escape first, on the window, so this listens there too. */
function onEscape(close: () => void) {
  return (panel: HTMLElement | null) => {
    const stage = panel?.closest('.style-stage');
    if (!stage) return;
    const listen = ({ key, target }: KeyboardEvent) => {
      if (key === 'Escape' && target instanceof Node && stage.contains(target))
        close();
    };
    window.addEventListener('keydown', listen, true);
    return () => window.removeEventListener('keydown', listen, true);
  };
}

const nextFrame = () => new Promise(requestAnimationFrame);

/** In an app the open menu has the focus. Here a pressed submenu asks for it. */
async function enterSubmenu({ target }: SyntheticEvent) {
  if (!(target instanceof Element)) return;
  const item = target.closest('[role="menuitem"][aria-haspopup]');
  if (!item) return;
  await nextFrame();
  await nextFrame();
  const submenu = item.getAttribute('aria-controls');
  if (!submenu) return;
  document
    .getElementById(submenu)
    ?.querySelector<HTMLElement>('[role^="menuitem"]')
    ?.focus({ preventScroll: true });
}

/**
 * On this page the menu starts open inside the sheet, so all of them can be
 * compared. Once closed, the trigger opens its own popover as it does in an app.
 */
export function OpenBlockMenu({
  trigger,
  panel,
}: {
  trigger: ReactNode;
  panel: ReactNode;
}) {
  const [isOpen, setOpen] = useState(true);
  const [closeOnEscape] = useState(() => onEscape(() => setOpen(false)));
  const close = (event: SyntheticEvent) => {
    if (!isOpen) return;
    event.preventDefault();
    event.stopPropagation();
    setOpen(false);
  };
  const hold = (event: SyntheticEvent) => {
    if (isOpen) event.stopPropagation();
  };
  return (
    <SelectionToolbar
      placement="below"
      align="start"
      className="style-open-toolbar"
    >
      <div
        data-editor-overlay=""
        className="style-open-bar flex w-fit items-center gap-0.5"
      >
        <div
          className="contents"
          onPointerDownCapture={hold}
          onMouseDownCapture={hold}
          onClickCapture={close}
          onKeyDownCapture={(event) => {
            if (event.key === 'Enter' || event.key === ' ') close(event);
          }}
        >
          {trigger}
        </div>
        <EditorToggleButton command="bold">
          <Bold aria-hidden="true" className="size-4" />
        </EditorToggleButton>
        <EditorToggleButton command="italic">
          <Italic aria-hidden="true" className="size-4" />
        </EditorToggleButton>
        <SelectionLinkButton />
      </div>
      {isOpen ? (
        <div
          data-editor-overlay=""
          className="style-open-menu w-fit"
          ref={closeOnEscape}
          onClickCapture={enterSubmenu}
        >
          {panel}
        </div>
      ) : null}
    </SelectionToolbar>
  );
}
