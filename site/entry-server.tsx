import { StrictMode } from 'react';
import { prerenderToNodeStream } from 'react-dom/static';
import { Router } from 'wouter';
import { prepareLibrary } from './ui/library.ts';
import { App } from './app.tsx';
import { stripLocale } from './i18n/config.ts';
import { loadLocale } from './i18n/locale-data.ts';

/** One page as HTML, after every lazy part of it has loaded. */
export async function renderPage(path: string): Promise<string> {
  const pathname = new URL(path, 'https://example.com').pathname;
  const { locale } = stripLocale(pathname);
  await Promise.all([loadLocale(locale), prepareLibrary('hero')]);
  let failure: unknown;
  const { prelude } = await prerenderToNodeStream(
    <StrictMode>
      <Router ssrPath={path}>
        <App />
      </Router>
    </StrictMode>,
    {
      onError: (error) => {
        failure ??= error;
      },
    }
  );
  let html = '';
  prelude.setEncoding('utf8');
  for await (const chunk of prelude) html += chunk;
  if (failure) throw new Error(`Cannot render ${path}`, { cause: failure });
  return html;
}
