const reloadedAt = 'heroui-editor-reloaded-at';
const pause = 10_000;

/** Turns down a second reload in a row, so a file that stays missing cannot loop. */
export function claimReload(storage: Storage, now = Date.now()) {
  try {
    if (now - Number(storage.getItem(reloadedAt)) < pause) return false;
    storage.setItem(reloadedAt, String(now));
    return true;
  } catch {
    return false;
  }
}

/**
 * A deploy removes the files an open tab still asks for, and the next page
 * would come up empty. The address is already the new one by then, so loading
 * it again brings the visitor to the page they clicked.
 */
export function reloadStaleBuild() {
  window.addEventListener('vite:preloadError', (event) => {
    if (!claimReload(window.sessionStorage)) return;
    event.preventDefault();
    window.location.reload();
  });
}
