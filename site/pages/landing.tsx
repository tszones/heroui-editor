import snippets from 'virtual:landing-code';
import { buttonVariants } from '@heroui/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { Link } from 'wouter';
import { CodeBlock } from '../components/code-block.tsx';
import { HighlightedCodeContent } from '../components/docs/highlighted-code.tsx';
import { InlineText } from '../components/inline-text.tsx';
import { AgentSection } from '../components/landing-agent.tsx';
import { FaqSection } from '../components/landing-faq.tsx';
import { LandingFeatures } from '../components/landing-features.tsx';
import { PricingBoundarySection } from '../components/landing-pricing-boundary.tsx';
import { QuickStartSection } from '../components/landing-quick-start.tsx';
import { LoadingIcon } from '../components/loading-icon.tsx';
import { useMessages } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';

const LandingDemo = lazy(() =>
  import('../components/landing-demo.tsx').then((module) => ({
    default: module.LandingDemo,
  }))
);

export function LandingDemoFallback() {
  const t = useMessages();
  return (
    <div className="landing-demo-placeholder">
      <LoadingIcon size="lg" label={t.hero.demoLoading} />
    </div>
  );
}

function HeroSection() {
  const t = useMessages();
  return (
    <section className="landing-hero" aria-labelledby="hero-title">
      <div className="hero-copy">
        <h1 id="hero-title">
          {t.hero.titleLine1}
          <br />
          <span>{t.hero.titleLine2}</span>
        </h1>
        <p className="landing-hero-description">{t.hero.body}</p>
        <div className="landing-hero-actions">
          <Link
            href="/docs/quick-start"
            className={buttonVariants({ size: 'lg' })}
          >
            {t.hero.primaryCta}{' '}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <Link
            href="/examples"
            className={buttonVariants({ size: 'lg', variant: 'ghost' })}
          >
            {t.hero.secondaryCta}
          </Link>
        </div>
        <p className="landing-availability">
          <InlineText text={t.hero.installNote} />
        </p>
      </div>
      <Suspense fallback={<LandingDemoFallback />}>
        <LandingDemo />
      </Suspense>
    </section>
  );
}

function Foundations() {
  const t = useMessages();
  return (
    <div className="landing-foundations">
      <p className="text-muted">{t.foundations.title}</p>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3 font-medium sm:gap-12">
        <a href="https://lexical.dev" target="_blank" rel="noreferrer">
          Lexical
        </a>
        <a href="https://react-aria.adobe.com" target="_blank" rel="noreferrer">
          React Aria
        </a>
        <a href="https://heroui.com" target="_blank" rel="noreferrer">
          HeroUI
        </a>
      </div>
    </div>
  );
}

function IntegrationSection() {
  const t = useMessages();
  return (
    <section
      className="landing-section landing-integration grid items-center gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16"
      aria-labelledby="integration-title"
    >
      <div className="max-w-md">
        <h2
          id="integration-title"
          className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl"
        >
          {t.integration.title}
        </h2>
        <p className="mt-5 text-base leading-7 text-muted">
          <InlineText text={t.integration.body} />
        </p>
        <Link
          href="/docs/source-registry"
          className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-accent hover:underline hover:underline-offset-4"
        >
          {t.integration.linkLabel}{' '}
          <ArrowUpRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
      <div className="min-w-0">
        <p className="mb-2 font-mono text-xs text-muted">
          {t.integration.fileName}
        </p>
        <CodeBlock className="shiki">
          <code>
            <HighlightedCodeContent lines={snippets.usage.lines} />
          </code>
        </CodeBlock>
        <p className="mt-2 text-xs leading-5 text-muted">
          {t.integration.note}
        </p>
      </div>
    </section>
  );
}

function ClosingSection() {
  const t = useMessages();
  return (
    <section
      className="landing-section landing-closing"
      aria-labelledby="closing-title"
    >
      <div className="max-w-xl">
        <h2
          id="closing-title"
          className="text-2xl font-semibold tracking-tight sm:text-3xl"
        >
          {t.closing.title}
        </h2>
        <p className="mt-3 text-base leading-7 text-muted">{t.closing.body}</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/docs/quick-start"
          className={buttonVariants({ size: 'lg' })}
        >
          {t.closing.primaryCta}{' '}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
        <Link
          href="/examples"
          className={buttonVariants({ variant: 'secondary', size: 'lg' })}
        >
          {t.closing.secondaryCta}
        </Link>
      </div>
    </section>
  );
}

export function LandingPage() {
  const t = useMessages();
  return (
    <div className="site-container landing-page">
      <Seo title={t.seo.title} description={t.seo.description} />
      <HeroSection />
      <Foundations />
      <LandingFeatures />
      <IntegrationSection />
      <QuickStartSection />
      <PricingBoundarySection />
      <FaqSection />
      <AgentSection />
      <ClosingSection />
    </div>
  );
}
