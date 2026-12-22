import { NoteEditor } from '../../../components/note-editor';
import { getNote } from '../../../lib/notes';
import { saveNoteAction } from './actions';

export default async function NotePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const note = await getNote(id);
  return (
    <main className="mx-auto w-full max-w-2xl p-6">
      <NoteEditor
        key={id}
        content={note?.content}
        version={note?.version ?? 0}
        save={saveNoteAction.bind(null, id)}
      />
    </main>
  );
}
