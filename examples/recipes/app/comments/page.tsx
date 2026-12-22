import { CommentList } from '../../components/comment-list';
import { getOpenComments } from '../../lib/comments';

export const dynamic = 'force-dynamic';

export default async function CommentsPage() {
  return (
    <main className="mx-auto w-full max-w-2xl p-6">
      <h1 className="text-2xl font-semibold">Open comments</h1>
      <CommentList comments={await getOpenComments()} />
    </main>
  );
}
