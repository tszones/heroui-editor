import { getNote, saveNote } from '../../../../lib/notes';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  // Check here that the signed-in user may edit this note.
  const { id } = await params;
  const { content, version } = await request.json();
  if (!content?.root || !Number.isInteger(version))
    return Response.json({ error: 'This is not a note.' }, { status: 400 });

  const saved = await saveNote(id, content, version);
  if (saved) return Response.json({ version: saved });
  return Response.json(await getNote(id), { status: 409 });
}
