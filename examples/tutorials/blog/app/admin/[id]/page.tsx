import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { PostEditor } from '../../../components/post-editor';
import { getDraft, postId } from '../../../lib/posts';

type Props = { params: Promise<{ id: string }> };

async function OpenDraft({ params }: Props) {
  const post = await getDraft(postId((await params).id));
  if (!post) notFound();
  return <PostEditor key={post.id} post={post} />;
}

export default function EditPostPage({ params }: Props) {
  return (
    <main>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <OpenDraft params={params} />
      </Suspense>
    </main>
  );
}
