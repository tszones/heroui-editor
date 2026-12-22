import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';

import { App } from './app.tsx';
import { localizePath, stripLocale } from './i18n/config.ts';
import { watchTyping } from './lib/stale-build.ts';
import { prepareTheme } from './lib/theme-store.ts';
import { readStatsChoice, startVisits } from './lib/visits.ts';
import './styles.css';

const container = document.getElementById('root');
if (!container) throw new Error('Missing #root element');

/** The page was written for this address, without settings from a shared link. */
function isPrerendered(root: HTMLElement): boolean {
  const { pathname, search } = window.location;
  if (root.dataset.page !== pathname) return false;
  return !(pathname.endsWith('/playground') && search);
}

// From here on the app deals with missing files itself. See `index.html`.
container.dataset.started = '';
watchTyping();
startVisits();
const { locale } = stripLocale(window.location.pathname);
const statsPage = readStatsChoice(
  window.location.href,
  localizePath(locale, '/privacy')
);
if (statsPage) window.history.replaceState(null, '', statsPage);

void prepareTheme().finally(() => {
  document.documentElement.style.removeProperty('visibility');
  const app = (
    <StrictMode>
      <App />
    </StrictMode>
  );
  if (isPrerendered(container)) hydrateRoot(container, app);
  else createRoot(container).render(app);
});
