import { buttonVariants } from '@heroui/react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'wouter';
import {
  type BlockEntry,
  freeBlocks,
  proPreviews,
  proPrice,
} from '../lib/block-catalog.ts';

function BlockList({ entries }: { entries: readonly BlockEntry[] }) {
  return (
    <ul className="divide-y divide-separator text-sm">
      {entries.map((entry) => (
        <li key={entry.id}>
          <Link href={'/blocks/' + entry.id} className="group block py-4">
            <span className="flex items-center justify-between gap-3 font-medium group-hover:underline">
              {entry.title}
              <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </span>
            <span className="mt-1 block text-muted">
              {entry.access === 'preview' ? entry.planned : entry.description}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function CorePlan() {
  return (
    <section className="flex min-w-0 flex-col gap-4">
      <h2 className="text-lg font-semibold">Editor core</h2>
      <p className="text-4xl font-semibold tracking-tight">Free</p>
      <p className="text-sm leading-6 text-muted">
        Use the editor, conversions and editable toolbar in commercial apps
        under MIT. The core is published on npm.
      </p>
      <BlockList entries={freeBlocks} />
      <div className="mt-auto">
        <Link
          href="/docs/source-registry"
          className={buttonVariants({ variant: 'secondary' })}
        >
          Explore the free source
        </Link>
      </div>
    </section>
  );
}

function ProPlan() {
  return (
    <section className="flex min-w-0 flex-col gap-4">
      <h2 className="text-lg font-semibold">Blocks Pro</h2>
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-4xl font-semibold tracking-tight">
          {proPrice}
        </span>{' '}
        <span className="text-sm text-muted">
          one-time payment per developer
        </span>
      </p>
      <p className="text-sm leading-6 text-muted">
        Source code, integration guides and tests for both workflows, with 12
        months of updates. Preview only. Sales haven’t opened yet.
      </p>
      <BlockList entries={proPreviews} />
      <div className="mt-auto">
        <Link
          href={'/blocks/' + proPreviews[0].id}
          className={buttonVariants({})}
        >
          Try a Pro preview
        </Link>
      </div>
    </section>
  );
}

export function PricingPage() {
  return (
    <div className="site-container py-10 sm:py-14">
      <title>Pricing | HeroUI Editor</title>
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
        Pricing
      </h1>
      <p className="mt-3 text-muted">
        Start with the free editor. Blocks Pro adds complete workflows you can
        adapt to your app.
      </p>
      <div className="my-10 grid gap-12 border-y border-separator py-9 md:grid-cols-2 lg:gap-24">
        <CorePlan />
        <ProPlan />
      </div>
      <section className="max-w-3xl space-y-3 text-sm leading-6 text-muted">
        <h2 className="text-lg font-semibold text-foreground">
          Proposed license for Blocks Pro
        </h2>
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[8rem_1fr]">
          <dt className="font-medium text-foreground">Who pays</dt>
          <dd>
            One license per developer with source access. No fees per document
            or end user.
          </dd>
          <dt className="font-medium text-foreground">Commercial use</dt>
          <dd>
            Ship multiple apps. You can’t resell or redistribute the source as a
            template.
          </dd>
          <dt className="font-medium text-foreground">Updates</dt>
          <dd>
            Includes 12 months of updates. Keep those versions indefinitely. No
            automatic renewal.
          </dd>
        </dl>
      </section>
    </div>
  );
}
