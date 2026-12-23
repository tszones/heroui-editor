import bodyFont from '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url';
import { Toast } from '@heroui/react';
import { type ReactNode, Suspense, useLayoutEffect } from 'react';
import { I18nProvider } from 'react-aria-components';
import { preload } from 'react-dom';
import { Redirect, Route, Router, Switch, useLocation } from 'wouter';
// The site's locale context must not evaluate the editor barrel before a demo
// or document needs it. The provider itself only depends on React.
import { EditorMessagesProvider } from '../src/editor-messages.tsx';

import { DocsBodyBoundary } from './components/docs/loading.tsx';
import { LoadingIcon } from './components/loading-icon.tsx';
import { SiteFooter } from './components/site-footer.tsx';
import { SiteHeader } from './components/site-header.tsx';
import { SkipLink } from './components/skip-link.tsx';
import { UmamiAnalytics } from './components/umami-analytics.tsx';
import {
  defaultLocale,
  localeBase,
  localizePath,
  readStoredLocale,
  stripLocale,
} from './i18n/config.ts';
import { editorMessagesFor } from './i18n/editor-messages.ts';
import { SiteI18nProvider, useI18n } from './i18n/provider.tsx';
import {
  AccountPage,
  AdminPage,
  BlocksPage,
  BuyPage,
  CliPage,
  ComponentsPage,
  ConfirmEmailPage,
  ExamplePage,
  ExamplesPage,
  FeedbackPage,
  ForgotPasswordPage,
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
import { pageMarkdown } from './lib/markdown-routes.ts';
import { proOffer } from './lib/pro-sale.ts';
import { startAtTop } from './lib/start-page.ts';
import { applyCustomTheme } from './lib/theme-module.ts';
import { DocsPage } from './pages/docs.tsx';
import { LandingPage } from './pages/landing.tsx';

// A visitor opening a preview from the bottom of Pricing should see its title.
function startPage(main: HTMLElement | null) {
  if (main && !window.location.hash) startAtTop();
}

export function RouteLoading() {
  const { t } = useI18n();
  return (
    <div className="site-container flex min-h-[calc(100svh-4rem)] items-center justify-center py-20">
      <LoadingIcon size="lg" label={t.loading} />
    </div>
  );
}

/** Keeps the header and footer when a page cannot be fetched. */
function RouteContent({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  return (
    <DocsBodyBoundary copy={t.docsLoading} className="site-container">
      <Suspense fallback={<RouteLoading />}>{children}</Suspense>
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
  const markdown = pageMarkdown(location);
  // Lines would wrap differently if the font arrived after the text. The home
  // page has its own display font.
  if (location !== '/')
    preload(bodyFont, { as: 'font', type: 'font/woff2', crossOrigin: '' });
  const isAccount = isAccountPath(location);
  // Custom themes stop at account pages and come back after them.
  useLayoutEffect(() => applyCustomTheme(), [isAccount]);
  const isDocs = ownsViewport(location);

  return (
    <div className="flex min-h-svh flex-col">
      {markdown && (
        <link rel="alternate" type="text/markdown" href={markdown} />
      )}
      <SkipLink />
      {isDocs ? null : <SiteHeader />}
      <main
        id="content"
        key={location.split('/')[1]}
        ref={isDocs ? undefined : startPage}
        className="flex-1"
      >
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
            <Route component={NotFoundPage} />
          </Switch>
        </RouteContent>
      </main>
      {isDocs ? null : <SiteFooter />}
    </div>
  );
}

export function App() {
  const [rawLocation] = useLocation();
  const { locale, path } = stripLocale(rawLocation);
  const stored = typeof window === 'undefined' ? null : readStoredLocale();
  if (locale === defaultLocale && stored && stored !== defaultLocale) {
    const suffix =
      typeof window === 'undefined'
        ? ''
        : window.location.search + window.location.hash;
    return <Redirect to={localizePath(stored, path) + suffix} replace />;
  }
  return (
    <>
      <UmamiAnalytics />
      <I18nProvider locale={locale}>
        <SiteI18nProvider locale={locale} path={path}>
          <EditorMessagesProvider messages={editorMessagesFor(locale)}>
            <Toast.Provider placement="bottom" />
            <Router base={localeBase(locale)}>
              <AppShell />
            </Router>
          </EditorMessagesProvider>
        </SiteI18nProvider>
      </I18nProvider>
    </>
  );
}
