import { Link } from 'wouter';
import { FlashcardPreview } from '../components/blocks/flashcard-preview.tsx';
import { WorkspacePreview } from '../components/blocks/workspace-preview.tsx';
import { CommandLine } from '../components/command-line.tsx';
import { ExamplePreview } from '../components/docs/example-preview.tsx';
import { Preview } from '../components/docs/preview.tsx';
import {
  type BlockEntry,
  findBlock,
  freeBlocks,
  proPreviews,
} from '../lib/block-catalog.ts';
import { installCommand } from '../lib/registry-catalog.ts';
import { NotFoundPage } from './not-found.tsx';

const previews = {
  flashcards: FlashcardPreview,
  workspace: WorkspacePreview,
};

function BlockLinks({
  active,
  title,
  entries,
}: {
  active: string;
  title: string;
  entries: readonly BlockEntry[];
}) {
  return (
    <div className="space-y-1">
      <h2 className="px-3 pb-1 text-sm text-muted">{title}</h2>
      {entries.map(({ id, title }) => (
        <Link
          key={id}
          href={'/blocks/' + id}
          aria-current={active === id ? 'page' : undefined}
          className="block rounded-lg px-3 py-2 text-sm hover:bg-default/50 aria-[current=page]:bg-default aria-[current=page]:font-medium"
        >
          {title}
        </Link>
      ))}
    </div>
  );
}

function BlockStage({ entry }: { entry: BlockEntry }) {
  if (entry.access === 'free') {
    return (
      <>
        <ExamplePreview example={entry.id} controls={false} />
        <p className="mb-3 text-sm text-muted">
          With the{' '}
          <Link
            className="text-accent hover:underline"
            href="/docs/installation"
          >
            core package
          </Link>{' '}
          installed, add this file from the{' '}
          <Link
            className="text-accent hover:underline"
            href="/docs/source-registry"
          >
            source registry
          </Link>
          .
        </p>
        <CommandLine
          command={installCommand(entry.id, window.location.origin)}
        />
      </>
    );
  }
  const Demo = previews[entry.id];
  return (
    <>
      <Preview>
        <Demo />
      </Preview>
      <div className="space-y-1 text-sm leading-6">
        <h3 className="font-medium">Planned for Blocks Pro</h3>
        <p className="text-muted">{entry.planned}</p>
        <Link
          href="/pricing"
          className="inline-block text-accent hover:underline"
        >
          See pricing
        </Link>
      </div>
    </>
  );
}

export function BlocksPage({ slug }: { slug?: string }) {
  const entry = findBlock(slug);
  if (!entry) return <NotFoundPage />;
  return (
    <div className="site-container py-10 sm:py-14">
      <title>{entry.title + ' | Blocks | HeroUI Editor'}</title>
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
        Blocks
      </h1>
      <p className="mt-3 text-muted">
        Copy a free React component or try a preview of a planned Pro workflow.
      </p>
      <div className="mt-9 grid gap-8 md:grid-cols-[13rem_minmax(0,1fr)] lg:gap-16">
        <nav
          aria-label="Editor blocks"
          className="-mx-3 grid grid-cols-2 items-start gap-y-6 self-start md:grid-cols-1"
        >
          <BlockLinks
            active={entry.id}
            title="Free source"
            entries={freeBlocks}
          />
          <BlockLinks
            active={entry.id}
            title="Pro previews"
            entries={proPreviews}
          />
        </nav>
        <section className="min-w-0" aria-labelledby="block-name">
          <h2 id="block-name" className="text-2xl font-semibold tracking-tight">
            {entry.title}
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            {entry.description}
          </p>
          <BlockStage key={entry.id} entry={entry} />
          <p className="mt-6 text-xs leading-5 text-muted">
            Edits reset when you leave this demo.
          </p>
        </section>
      </div>
    </div>
  );
}
