import { lazy, Suspense } from 'react';
import { Redirect, Route, Switch, useLocation } from 'wouter';

import { SiteFooter } from './components/site-footer.tsx';
import { SiteHeader } from './components/site-header.tsx';
import { docCatalog } from './lib/doc-catalog.ts';
import { pageMarkdown } from './lib/markdown-routes.ts';
import { LandingPage } from './pages/landing.tsx';

const BlocksPage = lazy(() =>
  import('./pages/blocks.tsx').then((module) => ({
    default: module.BlocksPage,
  }))
);
const DocsPage = lazy(() =>
  import('./pages/docs.tsx').then((module) => ({ default: module.DocsPage }))
);
const ExamplesPage = lazy(() =>
  import('./pages/examples.tsx').then((module) => ({
    default: module.ExamplesPage,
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

// A visitor opening a preview from the bottom of Pricing should see its title.
function startPage(main: HTMLElement | null) {
  if (main && !window.location.hash)
    window.scrollTo({ top: 0, behavior: 'instant' });
}

const homeTitle = 'HeroUI Editor — React block editor for HeroUI';
const homeDescription =
  'A React block editor for HeroUI v3 and Lexical. Read the quick start, try live examples, and edit the toolbar source in your project.';

function routeMeta(location: string) {
  if (location === '/')
    return { title: homeTitle, description: homeDescription };
  if (location.startsWith('/docs')) {
    const slug = location.split('/')[2] ?? 'introduction';
    const page = docCatalog.find((entry) => entry.slug === slug);
    return {
      title: `${page?.title ?? 'Documentation'} | HeroUI Editor`,
      description:
        page?.description ??
        'Documentation for HeroUI Editor, a React block editor for HeroUI v3 and Lexical.',
    };
  }
  if (location === '/examples')
    return {
      title: 'Examples | HeroUI Editor',
      description:
        'Try live HeroUI Editor examples and copy their React source: tables, code blocks, Mermaid diagrams, embeds and more.',
    };
  if (location === '/pricing')
    return {
      title: 'Pricing | HeroUI Editor',
      description:
        'The MIT editor core is free. Blocks Pro is $29 one-time per developer and preview only; sales have not opened.',
    };
  if (location.startsWith('/blocks'))
    return {
      title: 'Blocks | HeroUI Editor',
      description:
        'Free editor layouts and previews of planned Blocks Pro workflows.',
    };
  return {
    title: homeTitle,
    description: homeDescription,
  };
}

export function App() {
  const [location] = useLocation();
  const meta = routeMeta(location);
  const markdown = pageMarkdown(location);
  // Docs pages own the whole viewport: sidebar, article, and table of contents
  // are the chrome, the same way the HeroUI documentation site is built.
  const isDocs = location.startsWith('/docs');

  return (
    <div className="flex min-h-svh flex-col">
      <title>{meta.title}</title>
      <meta name="description" content={meta.description} />
      {markdown && (
        <link rel="alternate" type="text/markdown" href={markdown} />
      )}
      {isDocs ? null : <SiteHeader />}
      <main
        key={location.split('/')[1]}
        ref={isDocs ? undefined : startPage}
        className="flex-1"
      >
        <Suspense
          fallback={
            <div className="site-container py-20 text-sm text-muted">
              Loading…
            </div>
          }
        >
          <Switch>
            <Route path="/" component={LandingPage} />
            <Route path="/blocks/:slug?">
              {(params) => <BlocksPage slug={params.slug} />}
            </Route>
            <Route path="/pricing" component={PricingPage} />
            <Route path="/examples" component={ExamplesPage} />
            <Route path="/docs">
              <Redirect to="/docs/introduction" />
            </Route>
            <Route path="/docs/:slug">
              {(params) => <DocsPage slug={params.slug} />}
            </Route>
            <Route path="/components">
              <Redirect to="/docs/blocks" />
            </Route>
            <Route path="/playground">
              <Redirect to="/docs/content-state" />
            </Route>
            <Route component={NotFoundPage} />
          </Switch>
        </Suspense>
      </main>
      {isDocs ? null : <SiteFooter />}
    </div>
  );
}
