import { Button } from '@heroui/react';
import Link from 'next/link';
import { Suspense } from 'react';
import { listDrafts } from '../../lib/posts';
import { newPost } from './actions';

async function Drafts() {
  const drafts = await listDrafts();
  return (
    <ul className="flex flex-col gap-3">
      {drafts.map(({ id, title, published_at }) => (
        <li key={id} className="flex justify-between gap-4">
          <Link href={`/admin/${id}`} className="hover:underline">
            {title || 'Untitled'}
          </Link>
          <span className="text-sm text-muted">
            {published_at ? 'Published' : 'Draft'}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function AdminPage() {
  return (
    <main className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Posts</h1>
        <form action={newPost}>
          <Button type="submit">New post</Button>
        </form>
      </div>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Drafts />
      </Suspense>
    </main>
  );
}
