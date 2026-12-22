const onMac = () => /mac|iphone|ipad/i.test(navigator.platform);

function isShortcut(event: KeyboardEvent) {
  const held = onMac() ? event.metaKey : event.ctrlKey;
  if (!held || event.shiftKey || event.altKey) return false;
  return event.key.toLowerCase() === 'k' && !event.defaultPrevented;
}

/**
 * Opens the search on Command K or Control K while its button is on screen.
 * In an editor the same keys make a link, so they are left alone there.
 */
export function onSearchShortcut(open: () => void) {
  return (button: HTMLElement | null) => {
    if (!button) return;
    const listen = (event: KeyboardEvent) => {
      const { target } = event;
      if (!isShortcut(event) || !button.checkVisibility()) return;
      if (target instanceof HTMLElement && target.isContentEditable) return;
      event.preventDefault();
      if (!button.closest('[inert], [aria-hidden="true"]')) open();
    };
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  };
}
