import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';

import { App } from './app.tsx';
import {
  defaultLocale,
  localizePath,
  readStoredLocale,
  stripLocale,
} from './i18n/config.ts';
import {
  loadLocale,
  registeredLocale,
} from './i18n/locale-data.ts';
import { loadPart, watchTyping } from './lib/stale-build.ts';
import { prepareTheme } from './lib/theme-store.ts';
import { readStatsChoice, startVisits } from './lib/visits.ts';
import './styles.css';
import { libraryFor, libraryUrl, prepareLibrary, watchComposition } from './ui/library.ts';

const container = document.getElementById('root');
if (!container) throw new Error('Missing #root element');
const root = container;

/** Links can carry playground settings; the static page shows the default. */
function isDefaultPlayground(search: string): boolean {
  const params = new URLSearchParams(search);
  if (
    params.has('enable') ||
    params.has('capability') ||
    params.has('config')
  ) {
    return false;
  }
  const preset = params.get('preset');
  return preset === null || preset === 'writing';
}

/** The page was written for this address, without settings from a shared link. */
function isPrerendered(root: HTMLElement): boolean {
  const { pathname, search } = window.location;
  if (root.dataset.page !== pathname) return false;
  if (pathname.endsWith('/playground') && search)
    return isDefaultPlayground(search);
  return true;
}

// From here on the app deals with missing files itself. See `index.html`.
container.dataset.started = '';
watchTyping();
watchComposition();
const library = libraryFor(location.search);
startVisits();
const { locale } = stripLocale(window.location.pathname);
const stored = readStoredLocale();
const initialLocale =
  locale === defaultLocale && stored && stored !== defaultLocale
    ? stored
    : locale;
const statsPage = readStatsChoice(
  window.location.href,
  localizePath(locale, '/privacy')
);
if (statsPage) window.history.replaceState(null, '', statsPage);

function mount() {
  const app = (
    <StrictMode>
      <App />
    </StrictMode>
  );
  if (library === 'hero' && initialLocale === locale && isPrerendered(root)) hydrateRoot(root, app);
  else {
    // A fresh root cannot claim the metadata hoisted by the prerendered
    // HeroUI page. Leave resources and canonical page JSON-LD alone.
    if (root.dataset.page) {
      document.head.querySelectorAll(
        'title, meta[name="description"], meta[property^="og:"], meta[name^="twitter:"], link[rel="canonical"], link[rel="alternate"][hreflang], link[rel="alternate"][type="text/markdown"]'
      ).forEach(tag => tag.remove());
    }
    root.replaceChildren();
    createRoot(root).render(app);
  }
  root.dataset.ready = '';
}

function startupFailure() {
  document.documentElement.style.removeProperty('visibility');
  const back = document.createElement('a');
  if (library === 'hero') {
    root.dataset.ready = '';
    if (!root.dataset.page) {
      back.href = location.href;
      back.textContent = locale === 'zh-CN' ? '重新加载' : 'Reload';
      root.replaceChildren(back);
    }
    return;
  }
  back.href = libraryUrl(location.pathname + location.search + location.hash, 'hero', true);
  back.textContent = locale === 'zh-CN' ? '无法加载 shadcn/ui，使用 HeroUI 打开' : 'Could not load shadcn/ui. Open in HeroUI';
  root.replaceChildren(back);
  root.dataset.ready = '';
}
void Promise.all([prepareTheme().catch(() => {}), prepareLibrary(library)]).then(() => {
  document.documentElement.style.removeProperty('visibility');
  // The server-rendered page already shows this locale's copy. Wait for its
  // catalog before hydrating so every component reads the same words.
  if (registeredLocale(initialLocale)) {
    mount();
    return;
  }
  // On a failed download keep the server-rendered page readable. The stale
  // build reload above handles the usual deploy-window case.
  void loadPart(() => loadLocale(initialLocale)).then(mount, () => {
    if (library === 'shadcn') startupFailure();
  });
}, startupFailure);
