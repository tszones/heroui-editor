import { ArrowRight } from 'lucide-react';
import { Link } from 'wouter';

export function PricingBoundarySection() {
  return (
    <section
      id="open-source"
      className="border-t border-separator py-16 sm:py-24"
      aria-labelledby="open-source-title"
    >
      <div className="max-w-2xl">
        <h2
          id="open-source-title"
          className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl"
        >
          Open source core, optional Blocks Pro.
        </h2>
        <p className="mt-4 text-base leading-7 text-muted">
          The core editor is free to use under MIT. The optional Blocks Pro
          source pack is still a preview and has not opened for sale.
        </p>
      </div>
      <div className="mt-10 grid gap-10 border-y border-separator py-8 md:grid-cols-2 lg:gap-24">
        <div>
          <h3 className="text-lg font-semibold">Editor core</h3>
          <p className="mt-2 text-3xl font-semibold tracking-tight">Free</p>
          <p className="mt-3 text-sm leading-6 text-muted">
            Use the editor, conversions and editable toolbar in commercial apps
            under MIT. The core is published on npm.
          </p>
        </div>
        <div>
          <h3 className="text-lg font-semibold">Blocks Pro</h3>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
            <span className="text-3xl font-semibold tracking-tight">$29</span>
            <span className="text-sm text-muted">
              one-time payment per developer
            </span>
          </p>
          <p className="mt-3 text-sm leading-6 text-muted">
            Source code, integration guides and tests for both workflows, with
            12 months of updates. Preview only; sales have not opened yet.
          </p>
        </div>
      </div>
      <Link
        href="/pricing"
        className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline hover:underline-offset-4"
      >
        See pricing and availability
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </section>
  );
}
