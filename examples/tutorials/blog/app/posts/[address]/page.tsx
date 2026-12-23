import {
  DocumentReader,
  documentExcerpt,
  loadReaderFeatures,
} from 'heroui-editor/reader';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache, Suspense } from 'react';
import { getPost, postId } from '../../../lib/posts';

type Props = { params: Promise<{ address: string }> };

/** The title and the page both need the post. It is read once per visit. */
const findPost = cache(getPost);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await findPost(postId((await params).address));
  if (!post) return {};
  const description = documentExcerpt(post.content, { length: 160 });
  return { title: post.title, description };
}

async function Article({ params }: Props) {
  const post = await findPost(postId((await params).address));
  if (!post) notFound();
  return (
    <article className="flex flex-col gap-3">
      <h1 className="text-3xl font-semibold">{post.title || 'Untitled'}</h1>
      <time dateTime={post.published_at.toISOString()} className="text-muted">
        {post.published_at.toLocaleDateString('en', { dateStyle: 'long' })}
      </time>
      <DocumentReader
        document={post.content}
        {...(await loadReaderFeatures(post.content))}
      />
    </article>
  );
}

export default function PostPage({ params }: Props) {
  return (
    <main>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Article params={params} />
      </Suspense>
    </main>
  );
}
