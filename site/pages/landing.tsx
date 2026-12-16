import { buttonVariants } from '@heroui/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { Link } from 'wouter';
import { CodeBlock } from '../components/code-block.tsx';
import { AgentSection } from '../components/landing-agent.tsx';
import { FaqSection } from '../components/landing-faq.tsx';
import { LandingFeatures } from '../components/landing-features.tsx';
import { PricingBoundarySection } from '../components/landing-pricing-boundary.tsx';
import { QuickStartSection } from '../components/landing-quick-start.tsx';
import { WhySection } from '../components/landing-why.tsx';

const LandingDemo = lazy(() =>
  import('../components/landing-demo.tsx').then((module) => ({
    default: module.LandingDemo,
  }))
);

const usage = `import { Editor } from 'heroui-editor';
import { FormatToolbar } from './format-toolbar';

export function Note() {
  return (
    <Editor
      ariaLabel="Note"
      toolbar={<FormatToolbar />}
    />
  );
}`;

function HeroSection() {
  return (
    <section className="grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14 lg:py-24">
      <div className="max-w-xl">
        <p className="mb-6 text-sm text-muted">Open source MIT editor</p>
        <h1 className="text-[clamp(2.75rem,4.8vw,4rem)] leading-[1.06] font-semibold tracking-[-0.045em]">
          React block editor.
          <br />
          Native to HeroUI.
        </h1>
        <p className="mt-6 max-w-md text-base leading-7 text-muted sm:text-lg sm:leading-8">
          A block editor built on Lexical and HeroUI v3, with a toolbar you can
          copy into your project and customize button by button.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            href="/docs/quick-start"
            className={buttonVariants({ size: 'lg' })}
          >
            Read the quick start{' '}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <Link
            href="/examples"
            className={buttonVariants({ size: 'lg', variant: 'ghost' })}
          >
            Browse examples
          </Link>
        </div>
        <p className="mt-5 max-w-md text-xs leading-5 text-muted">
          Install the MIT core with{' '}
          <code className="font-mono">bun add heroui-editor</code> and copy the
          toolbar or layout from the source registry.{' '}
          <Link
            href="/docs/installation"
            className="text-foreground underline underline-offset-4"
          >
            Read installation
          </Link>{' '}
          or{' '}
          <Link
            href="/examples"
            className="text-foreground underline underline-offset-4"
          >
            browse the free examples
          </Link>
          .
        </p>
      </div>
      <Suspense
        fallback={
          <div
            className="min-h-[520px] rounded-2xl border border-separator bg-surface-secondary/60"
            aria-hidden="true"
          />
        }
      >
        <LandingDemo />
      </Suspense>
    </section>
  );
}

function Foundations() {
  return (
    <div className="flex flex-col gap-5 border-t border-separator py-7 text-sm sm:flex-row sm:items-center sm:justify-between">
      <p className="text-muted">Built on familiar foundations.</p>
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
  return (
    <section
      className="grid items-center gap-8 border-t border-separator py-16 sm:py-24 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14"
      aria-labelledby="integration-title"
    >
      <div className="max-w-md">
        <h2
          id="integration-title"
          className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl"
        >
          Your toolbar lives in your repo.
        </h2>
        <p className="mt-5 text-base leading-7 text-muted">
          Edit the buttons in <code>format-toolbar.tsx</code>. The core handles
          selection, undo and document storage formats. Upgrading the package
          leaves your files in place.
        </p>
        <Link
          href="/docs/source-registry"
          className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-accent hover:underline hover:underline-offset-4"
        >
          View the two source files{' '}
          <ArrowUpRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
      <div className="min-w-0">
        <div className="mb-2 flex items-center gap-2 font-mono text-xs text-muted">
          <span>note.tsx</span>
        </div>
        <CodeBlock>
          <code>{usage}</code>
        </CodeBlock>
        <p className="text-xs leading-5 text-muted">
          React 19, Tailwind CSS v4, and the open source HeroUI v3 components.
        </p>
      </div>
    </section>
  );
}

export function LandingPage() {
  return (
    <div className="site-container">
      <HeroSection />
      <Foundations />
      <LandingFeatures />
      <QuickStartSection />
      <WhySection />
      <IntegrationSection />
      <PricingBoundarySection />
      <FaqSection />
      <AgentSection />
      <section
        className="flex flex-col gap-6 border-t border-separator py-14 sm:flex-row sm:items-center sm:justify-between sm:py-18"
        aria-labelledby="closing-title"
      >
        <div className="max-w-xl">
          <h2
            id="closing-title"
            className="text-2xl font-semibold tracking-tight sm:text-3xl"
          >
            Start with the editor that lives in your repo.
          </h2>
          <p className="mt-3 text-base leading-7 text-muted">
            Read the quick start, or browse the live examples and copy the
            toolbar source into your project.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/docs/quick-start"
            className={buttonVariants({ size: 'lg' })}
          >
            Read the quick start{' '}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <Link
            href="/examples"
            className={buttonVariants({ variant: 'secondary', size: 'lg' })}
          >
            Browse examples
          </Link>
        </div>
      </section>
    </div>
  );
}
