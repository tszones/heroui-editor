import { loadReaderFeatures } from 'heroui-editor/reader';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { Article } from '../../../components/article';
import { describeDocument } from '../../../lib/describe-document';
import { getNote } from '../../../lib/notes';

type Props = { params: Promise<{ id: string }> };

/** Both functions below ask for the note. It is read once per visit. */
const getPost = cache(getNote);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const post = await getPost(id);
  if (!post) return {};
  const { title, description } = describeDocument(post.content);
  return {
    title,
    description,
    openGraph: { type: 'article', title, description },
  };
}

export default async function PostPage({ params }: Props) {
  const { id } = await params;
  const post = await getPost(id);
  if (!post) notFound();
  return (
    <main className="mx-auto w-full max-w-4xl p-6">
      <Article
        content={post.content}
        features={await loadReaderFeatures(post.content)}
      />
    </main>
  );
}
