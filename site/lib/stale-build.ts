const reloadedAt = 'heroui-editor-reloaded-at';
const pause = 60_000;
const waits = [1000, 2000, 4000];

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

let hasTyped = false;

/** After this, no page reloads by itself once the visitor has typed in it. */
export function watchTyping(target: EventTarget = window) {
  const typed = () => {
    hasTyped = true;
  };
  // The editor cancels `beforeinput`, and then no `input` follows.
  target.addEventListener('beforeinput', typed, true);
  target.addEventListener('input', typed, true);
}

/** The file named in the error, and all files the page has asked for so far. */
function filesInUse(problem: unknown) {
  // Safari does not say which file it was. The others name the page's own file
  // even when the missing one is a file that it imports.
  const named = String(problem).match(
    /(?:https?:\/\/[^/\s]+)?\/assets\/\S+/
  )?.[0];
  const links = document.querySelectorAll<HTMLLinkElement>(
    'link[rel="modulepreload"][href*="/assets/"]'
  );
  const urls = [...links].map((link) => link.href);
  if (named) urls.push(new URL(named, window.location.href).href);
  return [...new Set(urls)];
}

/**
 * Waits until no file is missing, for some seconds at most. Safari remembers a
 * missing file even across a reload, and forgets it once the file is fetched.
 */
async function waitForFile(problem: unknown) {
  let missing = filesInUse(problem);
  for (const wait of waits) {
    await new Promise((resolve) => setTimeout(resolve, wait));
    const found = await Promise.all(
      missing.map((url) =>
        fetch(url, { cache: 'reload' }).then(
          (response) => response.ok,
          () => false
        )
      )
    );
    missing = missing.filter((_, index) => !found[index]);
    if (!missing.length) return true;
  }
  return false;
}

const page = {
  mayReload: () => !hasTyped && claimReload(window.sessionStorage),
  waitForFile,
  reload: () => window.location.reload(),
};

/**
 * Loads a part of the site. While a deploy is on its way a file can be missing
 * for some seconds. Browsers remember a failed import, so asking again is no
 * use: once the file is there, the page is loaded anew. The address is already
 * the one the visitor clicked. This happens once. After that the error goes to
 * the boundary, which shows a message and a button.
 */
export async function loadPart<T>(
  load: () => Promise<T>,
  { mayReload, waitForFile, reload } = page
): Promise<T> {
  try {
    return await load();
  } catch (problem) {
    if (!mayReload()) {
      // Still needed for the button in the message to work in Safari.
      void waitForFile(problem);
      throw problem;
    }
    const ready = await waitForFile(problem);
    // Show the route's reload button when a dependency is still missing.
    // Somebody may also have started to write while the files were checked.
    if (!ready || hasTyped) throw problem;
    reload();
    // The page goes on showing that it loads until the browser leaves it.
    return new Promise<never>(() => {});
  }
}
