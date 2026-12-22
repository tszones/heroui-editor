import { ReviewEditor } from '../../../components/review-editor';
import { getNote } from '../../../lib/notes';

export default async function ReviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const note = await getNote(id);
  // Use the name of the signed-in person here.
  const author = 'Mina';
  return (
    <main className="mx-auto w-full max-w-5xl p-6">
      <ReviewEditor key={id} id={id} note={note ?? {}} author={author} />
    </main>
  );
}
