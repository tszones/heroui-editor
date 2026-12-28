import { LibraryContext, libraryUrl, useSiteLibrary } from './ui/library.ts';
import bodyFont from '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url';
import displayFont from '@fontsource-variable/inter/files/inter-latin-opsz-normal.woff2?url';
import {
  type ReactNode,
  Suspense,
  useEffect,
  useLayoutEffect,
  useReducer,
  useSyncExternalStore,
} from 'react';
import { I18nProvider } from 'react-aria-components';
import { preload } from 'react-dom';
import { Redirect, Route, Router, Switch, useLocation } from 'wouter';
// The site's locale context must not evaluate the editor barrel or its English
// labels before a demo or document needs them. The provider only uses React
// and the first-download texts.
import { EditorMessagesProvider } from '../src/first-messages.tsx';

import { DocsBodyBoundary, RouteLoading } from './components/docs/loading.tsx';
import { LibraryGuide } from './components/library-guide.tsx';
import { MarkdownAlternate } from './components/markdown-alternate.tsx';
import { SiteFooter } from './components/site-footer.tsx';
import { ThemeFonts } from './components/theme-fonts.tsx';
import { SiteHeader } from './components/site-header.tsx';
import { SiteToastHost } from './components/site-toast.tsx';
import { SkipLink } from './components/skip-link.tsx';
import { UmamiAnalytics } from './components/umami-analytics.tsx';
import {
  defaultLocale,
  localeBase,
  localizePath,
  readStoredLocale,
  stripLocale,
} from './i18n/config.ts';
import { loadLocale, registeredLocale } from './i18n/locale-data.ts';
import { SiteI18nProvider, useI18n } from './i18n/provider.tsx';
import {
  AccountPage,
  AdminPage,
  BlocksPage,
  BuyPage,
  CliPage,
  ComponentsPage,
  ConfirmEmailPage,
  DocsPage,
  ExamplePage,
  ExamplesPage,
  FeedbackPage,
  ForgotPasswordPage,
  LandingPage,
  LoginPage,
  NotFoundPage,
  PlaygroundPage,
  PricingPage,
  PrivacyPage,
  ProPage,
  PurchasesPage,
  RegisterPage,
  ResetPasswordPage,
  TemplatesPage,
  TermsPage,
  ThemesPage,
  WordToMarkdownPage,
} from './lazy-pages.ts';
import { isAccountPath } from './lib/account-routes.ts';
import { proOffer } from './lib/pro-sale.ts';
import { startAtTop } from './lib/start-page.ts';
import { loadDesignSystemCss } from './lib/pro-themes.ts';
import { applyCustomTheme } from './lib/theme-module.ts';

// A visitor opening a preview from the bottom of Pricing should see its title.
function startPage(main: HTMLElement | null) {
  if (main && !window.location.hash) startAtTop();
}

/** Keeps the header and footer when a page cannot be fetched. */
function RouteContent({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [location] = useLocation();
  return (
    <DocsBodyBoundary copy={t.docsLoading} className="site-container">
      <Suspense fallback={<RouteLoading docs={ownsViewport(location)} />}>
        {children}
      </Suspense>
    </DocsBodyBoundary>
  );
}

/** One full screen from the start keeps the footer still. */
function ThemesRoute() {
  return (
    <div className="min-h-[calc(100svh-4rem)]">
      <RouteContent>
        <ThemesPage />
      </RouteContent>
    </div>
  );
}

/**
 * Docs pages own the whole viewport: sidebar, article, and table of contents
 * are the chrome, the same way the HeroUI documentation site is built.
 */
const ownsViewport = (location: string) =>
  ['/docs', '/blocks', '/examples'].some(
    (segment) => location === segment || location.startsWith(segment + '/')
  );

function AppShell() {
  const [location] = useLocation();
  // Lines would wrap differently if the font arrived after the text. Preload
  // only the Inter face the page draws with: the landing layout (home,
  // components, templates) uses the display file, preloaded by landing.tsx;
  // the theme stage picks its face by width (see themes.css); the rest use the
  // text file.
  if (location === '/components' || location === '/templates')
    preload(displayFont, { as: 'font', type: 'font/woff2', crossOrigin: '' });
  else if (location !== '/' && location !== '/themes')
    preload(bodyFont, { as: 'font', type: 'font/woff2', crossOrigin: '' });
  const isAccount = isAccountPath(location);
  // Custom themes stop at account pages and come back after them.
  useLayoutEffect(() => applyCustomTheme(), [isAccount]);
  const isDocs = ownsViewport(location);

  return (
    <div className="flex min-h-svh flex-col">
      {location === '/themes' && <ThemeFonts />}
      <MarkdownAlternate />
      <SkipLink />
      {isDocs ? null : <SiteHeader />}
      <main
        id="content"
        key={location.split('/')[1]}
        ref={isDocs ? undefined : startPage}
        className="flex-1"
      >
        {['/pro','/pricing','/buy','/purchases','/templates'].includes(location) && <div className="site-container"><LibraryGuide commercial /></div>}
        <RouteContent>
          <Switch>
            <Route path="/" component={LandingPage} />
            <Route path="/blocks/:slug?">
              {(params) => <BlocksPage slug={params.slug} />}
            </Route>
            <Route path="/pricing">
              <PricingPage />
            </Route>
            {proOffer && (
              <Route path="/pro">
                <ProPage offer={proOffer} />
              </Route>
            )}
            <Route path="/feedback" component={FeedbackPage} />
            <Route path="/terms">
              <TermsPage />
            </Route>
            <Route path="/privacy" component={PrivacyPage} />
            <Route path="/login" component={LoginPage} />
            <Route path="/register" component={RegisterPage} />
            <Route path="/forgot-password" component={ForgotPasswordPage} />
            <Route path="/reset-password" component={ResetPasswordPage} />
            <Route path="/confirm-email" component={ConfirmEmailPage} />
            <Route path="/account" component={AccountPage} />
            <Route path="/purchases" component={PurchasesPage} />
            <Route path="/buy" component={BuyPage} />
            <Route path="/cli" component={CliPage} />
            <Route path="/admin" component={AdminPage} />
            <Route path="/examples" component={ExamplesPage} />
            <Route path="/examples/:slug">
              {(params) => <ExamplePage slug={params.slug} />}
            </Route>
            <Route path="/docs">
              <Redirect to="/docs/introduction" />
            </Route>
            <Route path="/docs/:slug">
              {(params) => <DocsPage slug={params.slug} />}
            </Route>
            <Route path="/components" component={ComponentsPage} />
            <Route path="/templates" component={TemplatesPage} />
            <Route path="/playground" component={PlaygroundPage} />
            <Route path="/word-to-markdown" component={WordToMarkdownPage} />
            <Route path="/themes">
              <ThemesRoute />
            </Route>
            <Route><NotFoundPage /></Route>
          </Switch>
        </RouteContent>
      </main>
      {isDocs ? null : <SiteFooter />}
    </div>
  );
}

const neverChanges = () => () => undefined;

export function App() {
  const [rawLocation] = useLocation();
  const library = useSiteLibrary();
  const hrefs = (path: string) => libraryUrl(path, library);
  useLayoutEffect(() => {
    const root = document.documentElement;
    const changed = (root.dataset.library ?? 'hero') !== library;
    root.dataset.library = library;
    if (changed) void loadDesignSystemCss(root.dataset.themePreset).catch(() => {});
  }, [library]);
  const { locale, path } = stripLocale(rawLocation);
  const data = registeredLocale(locale);
  const [, refresh] = useReducer((count: number) => count + 1, 0);
  useEffect(() => {
    if (data) return;
    let live = true;
    void loadLocale(locale).then(
      () => {
        if (live) refresh();
      },
      () => {}
    );
    return () => {
      live = false;
    };
  }, [data, locale]);
  // Only a real locale redirect needs the suffix. Publishing a hash as a
  // separate update during hydration discards the suspended route's markup.
  const redirect = useSyncExternalStore(
    neverChanges,
    () => {
      const stored = readStoredLocale();
      if (locale !== defaultLocale || !stored || stored === locale) return null;
      return localizePath(stored, path) + window.location.search + window.location.hash;
    },
    () => null
  );
  if (redirect) return <Redirect to={redirect} replace />;
  // The entry awaits the catalog before hydrating or navigating to a locale.
  if (!data) return null;
  return (
    <>
      <UmamiAnalytics />
      <I18nProvider locale={locale}>
        <LibraryContext.Provider value={library}>
        <SiteI18nProvider locale={locale} path={path} messages={data.messages}>
          <EditorMessagesProvider messages={data.editorMessages}>
              <SiteToastHost />
              <Router base={localeBase(locale)} hrefs={hrefs} aroundNav={(go, to, options) => go(hrefs(to), options)}>
                <AppShell />
              </Router>
          </EditorMessagesProvider>
        </SiteI18nProvider>
        </LibraryContext.Provider>
      </I18nProvider>
    </>
  );
}
