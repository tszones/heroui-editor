import { documentExcerpt } from 'heroui-editor/reader';
import Link from 'next/link';
import { Suspense } from 'react';
import { listPosts, postPath } from '../lib/posts';

async function Posts() {
  const posts = await listPosts();
  if (posts.length === 0) return <p>Nothing published yet.</p>;
  return posts.map((post) => (
    <article key={post.id} className="flex flex-col gap-2">
      <h2 className="text-xl font-medium">
        <Link href={postPath(post)} className="hover:underline">
          {post.title || 'Untitled'}
        </Link>
      </h2>
      <p className="text-muted">
        {documentExcerpt(post.content, { length: 200 })}
      </p>
    </article>
  ));
}

export default function HomePage() {
  return (
    <main className="flex flex-col gap-10">
      <h1 className="text-3xl font-semibold">Field Notes</h1>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Posts />
      </Suspense>
    </main>
  );
}
