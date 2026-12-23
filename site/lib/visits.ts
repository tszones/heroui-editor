/**
 * What the site counts besides opened pages. Only the name of the action and
 * the page it happened on are sent, never what someone wrote or copied.
 */
export type VisitAction =
  | 'try-editor'
  | 'try-pro'
  | 'copy-install'
  | 'copy-code'
  | 'use-tool'
  | 'open-checkout'
  | 'open-github'
  | 'open-npm'
  | 'page-error';

type Payload = { name?: string; url?: string; referrer?: string };
type Tracker = { track: (name: string) => unknown };

declare global {
  interface Window {
    umami?: Tracker;
    cleanVisit?: typeof cleanVisit;
  }
}

/** Umami's own switch: its script reads this key before everything it sends. */
const offKey = 'umami.disabled';
const siteHost = 'heroui-editor.tszones.com';
const listeners = new Set<() => void>();
let waiting: VisitAction[] = [];
let lastPage = '';

export function isCounted() {
  try {
    return !localStorage.getItem(offKey);
  } catch {
    return true;
  }
}

export function setCounted(counted: boolean) {
  try {
    if (counted) localStorage.removeItem(offKey);
    else localStorage.setItem(offKey, '1');
  } catch {
    // Without storage the switch stays where it was.
  }
  for (const listener of listeners) listener();
}

export function subscribeCounted(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Local copies, previews and automated browsers are ours, not visitors. */
export function isVisitor(
  host = location.hostname,
  browser: Pick<Navigator, 'userAgent' | 'webdriver'> = navigator
) {
  return (
    host === siteHost &&
    !browser.webdriver &&
    !/headless/i.test(browser.userAgent)
  );
}

export function countVisit(action: VisitAction) {
  if (typeof window === 'undefined') return;
  if (window.umami) window.umami.track(action);
  // The script loads after the page. A blocked one never empties this list.
  else if (waiting.length < 9) waiting.push(action);
}

/** An address without its hash and parameters, except where a link was posted. */
function plainAddress(address: string) {
  const url = new URL(address, `https://${siteHost}`);
  for (const key of [...url.searchParams.keys()])
    if (!key.startsWith('utm_')) url.searchParams.delete(key);
  url.hash = '';
  return url.href;
}

/** Umami hands over everything it is about to send, see `data-before-send`. */
export function cleanVisit(_type: string, payload: Payload) {
  // Umami misses the back button and would name the page that was left.
  const url = plainAddress(
    (payload.name && location.href) || payload.url || '/'
  );
  if (!payload.name) {
    // Changing a setting rewrites the address, which is not another page.
    if (url === lastPage) return null;
    lastPage = url;
  }
  const early = waiting;
  waiting = [];
  for (const action of early) window.umami?.track(action);
  const referrer = payload.referrer && plainAddress(payload.referrer);
  return { ...payload, url, referrer };
}

/** Typing by hand in an editor. Scripts and form fields do not count. */
export function countTyping(page: Document, action: VisitAction) {
  const onInput = (event: InputEvent) => {
    const field = event.target as HTMLElement | null;
    if (!event.isTrusted || !event.inputType.startsWith('insert')) return;
    if (!field?.isContentEditable) return;
    page.removeEventListener('beforeinput', onInput, true);
    countVisit(action);
  };
  page.addEventListener('beforeinput', onInput, true);
}

export function linkAction(link: URL | HTMLAnchorElement): VisitAction | null {
  const { hostname, pathname } = link;
  if (hostname === 'github.com' && pathname.startsWith('/tszones/'))
    return 'open-github';
  if (/^(www\.)?npmjs\.com$/.test(hostname)) return 'open-npm';
  if (hostname === siteHost && /^(\/zh-CN)?\/try\/?$/.test(pathname))
    return 'try-pro';
  return null;
}

function countLink(event: MouseEvent) {
  if (event.type === 'auxclick' && event.button !== 1) return;
  const link = (event.target as Element | null)?.closest?.('a[href]');
  const action = link && linkAction(link as HTMLAnchorElement);
  if (action) countVisit(action);
}

/** Our own code failed. Extensions fail on the same page and are not ours. */
export function countError({ filename }: ErrorEvent) {
  if (!filename?.startsWith(`${location.origin}/assets/`)) return;
  window.removeEventListener('error', countError);
  countVisit('page-error');
}

/** `?stats=off` on any page leaves this browser out, `?stats=on` undoes it. */
export function readStatsChoice(address: string, privacyPath: string) {
  const choice = new URL(address).searchParams.get('stats');
  if (choice !== 'off' && choice !== 'on') return null;
  setCounted(choice === 'on');
  return `${privacyPath}#legal-analytics`;
}

export function startVisits() {
  window.cleanVisit = cleanVisit;
  countTyping(document, 'try-editor');
  window.addEventListener('error', countError);
  document.addEventListener('click', countLink, true);
  document.addEventListener('auxclick', countLink, true);
}
