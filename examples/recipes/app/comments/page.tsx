import { connection } from 'next/server';
import { CommentList } from '../../components/comment-list';
import { getOpenComments } from '../../lib/comments';

export default async function CommentsPage() {
  await connection(); // Ask on every visit, not once during the build.
  return (
    <main className="mx-auto w-full max-w-2xl p-6">
      <h1 className="text-2xl font-semibold">Open comments</h1>
      <CommentList comments={await getOpenComments()} />
    </main>
  );
}
