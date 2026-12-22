import { AutosaveEditor } from '../../../components/autosave-editor';
import { getNote } from '../../../lib/notes';

export default async function DraftPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const note = await getNote(id);
  return (
    <main className="mx-auto w-full max-w-2xl p-6">
      <AutosaveEditor key={id} id={id} note={note ?? {}} />
    </main>
  );
}
