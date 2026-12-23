import Link from 'next/link';
import { Suspense } from 'react';
import { ReviewEditor } from '../components/review-editor';
import { readSaved } from '../lib/document';
import { findPerson, people } from '../lib/people';

type Props = { searchParams: Promise<{ as?: string }> };

async function Review({ searchParams }: Props) {
  const current = findPerson((await searchParams).as);
  const saved = readSaved();
  return (
    <>
      <nav className="flex gap-4 text-sm">
        {Object.entries(people).map(([id, { name }]) => (
          <Link
            key={id}
            href={`/?as=${id}`}
            aria-current={id === current ? 'page' : undefined}
            className="text-muted aria-[current]:font-medium aria-[current]:text-foreground"
          >
            {name}
          </Link>
        ))}
      </nav>
      <ReviewEditor
        key={`${current}-${saved.version}`}
        person={people[current]}
        saved={saved}
      />
    </>
  );
}

export default function ReviewPage({ searchParams }: Props) {
  return (
    <main className="flex flex-col gap-6">
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Review searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
