import { Toast } from '@heroui/react';
import { lazy, Suspense, useLayoutEffect } from 'react';
import { I18nProvider } from 'react-aria-components';
import { Redirect, Route, Router, Switch, useLocation } from 'wouter';
// The site's locale context must not evaluate the editor barrel before a demo
// or document needs it. The provider itself only depends on React.
import { EditorMessagesProvider } from '../src/editor-messages.tsx';

import { LoadingIcon } from './components/loading-icon.tsx';
import { SiteFooter } from './components/site-footer.tsx';
import { SiteHeader } from './components/site-header.tsx';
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
import { isAccountPath } from './lib/account-routes.ts';
import { defaultExampleId } from './lib/example-catalog.ts';
import { pageMarkdown } from './lib/markdown-routes.ts';
import { proOffer } from './lib/pro-sale.ts';
import { applyCustomTheme } from './lib/theme-module.ts';
import { DocsPage } from './pages/docs.tsx';
import { LandingPage } from './pages/landing.tsx';

const TermsPage = lazy(() =>
  import('./pages/legal.tsx').then((module) => ({ default: module.TermsPage }))
);
const PrivacyPage = lazy(() =>
  import('./pages/legal.tsx').then((module) => ({
    default: module.PrivacyPage,
  }))
);
const FeedbackPage = lazy(() =>
  import('./pages/feedback.tsx').then((module) => ({
    default: module.FeedbackPage,
  }))
);
const BlocksPage = lazy(() =>
  import('./pages/blocks.tsx').then((module) => ({
    default: module.BlocksPage,
  }))
);
const ComponentsPage = lazy(() =>
  import('./pages/components.tsx').then((module) => ({
    default: module.ComponentsPage,
  }))
);
const ExamplePage = lazy(() =>
  import('./pages/examples.tsx').then((module) => ({
    default: module.ExamplePage,
  }))
);
const PlaygroundPage = lazy(() =>
  import('./pages/playground.tsx').then((module) => ({
    default: module.PlaygroundPage,
  }))
);
const NotFoundPage = lazy(() =>
  import('./pages/not-found.tsx').then((module) => ({
    default: module.NotFoundPage,
  }))
);
const PricingPage = lazy(() =>
  import('./pages/pricing.tsx').then((module) => ({
    default: module.PricingPage,
  }))
);
const ProPage = lazy(() =>
  import('./pages/pro.tsx').then((module) => ({ default: module.ProPage }))
);
const LoginPage = lazy(() =>
  import('./pages/login.tsx').then((module) => ({
    default: module.LoginPage,
  }))
);
const RegisterPage = lazy(() =>
  import('./pages/register.tsx').then((module) => ({
    default: module.RegisterPage,
  }))
);
const ForgotPasswordPage = lazy(() =>
  import('./pages/forgot-password.tsx').then((module) => ({
    default: module.ForgotPasswordPage,
  }))
);
const ResetPasswordPage = lazy(() =>
  import('./pages/reset-password.tsx').then((module) => ({
    default: module.ResetPasswordPage,
  }))
);
const ConfirmEmailPage = lazy(() =>
  import('./pages/confirm-email.tsx').then((module) => ({
    default: module.ConfirmEmailPage,
  }))
);
const AccountPage = lazy(() =>
  import('./pages/account.tsx').then((module) => ({
    default: module.AccountPage,
  }))
);
const PurchasesPage = lazy(() =>
  import('./pages/purchases.tsx').then((module) => ({
    default: module.PurchasesPage,
  }))
);
const CliPage = lazy(() =>
  import('./pages/cli.tsx').then((module) => ({
    default: module.CliPage,
  }))
);
const AdminPage = lazy(() =>
  import('./pages/admin.tsx').then((module) => ({
    default: module.AdminPage,
  }))
);
const ThemesPage = lazy(() =>
  import('./pages/themes.tsx').then((module) => ({
    default: module.ThemesPage,
  }))
);

// A visitor opening a preview from the bottom of Pricing should see its title.
function startPage(main: HTMLElement | null) {
  if (main && !window.location.hash)
    window.scrollTo({ top: 0, behavior: 'instant' });
}

export function RouteLoading() {
  const { t } = useI18n();
  return (
    <div className="site-container flex min-h-[50svh] items-center justify-center py-20">
      <LoadingIcon size="lg" label={t.loading} />
    </div>
  );
}

/** One full screen from the start keeps the footer still. */
function ThemesRoute() {
  return (
    <div className="min-h-[calc(100svh-4rem)]">
      <Suspense fallback={<RouteLoading />}>
        <ThemesPage />
      </Suspense>
    </div>
  );
}

function AppShell() {
  const [location] = useLocation();
  const markdown = pageMarkdown(location);
  const isAccount = isAccountPath(location);
  // Custom themes stop at account pages and come back after them.
  useLayoutEffect(() => applyCustomTheme(), [isAccount]);
  // Docs pages own the whole viewport: sidebar, article, and table of contents
  // are the chrome, the same way the HeroUI documentation site is built.
  const isDocs = ['/docs', '/blocks', '/examples'].some(
    (segment) => location === segment || location.startsWith(segment + '/')
  );

  return (
    <div className="flex min-h-svh flex-col">
      {markdown && (
        <link rel="alternate" type="text/markdown" href={markdown} />
      )}
      {isDocs ? null : <SiteHeader />}
      <main
        key={location.split('/')[1]}
        ref={isDocs ? undefined : startPage}
        className="flex-1"
      >
        <Suspense fallback={<RouteLoading />}>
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
            <Route path="/cli" component={CliPage} />
            <Route path="/admin" component={AdminPage} />
            <Route path="/examples">
              <Redirect to={`/examples/${defaultExampleId}`} replace />
            </Route>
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
            <Route path="/playground" component={PlaygroundPage} />
            <Route path="/themes">
              <ThemesRoute />
            </Route>
            <Route component={NotFoundPage} />
          </Switch>
        </Suspense>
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
