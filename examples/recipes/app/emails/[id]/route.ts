import { renderNoteEmail } from '../../../lib/note-email';
import { getNote } from '../../../lib/notes';

/** Shows the email in the browser. Send the same `html` with your mail service. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const note = await getNote(id);
  if (!note) return new Response('Not found', { status: 404 });
  const { html } = renderNoteEmail(note.content);
  return new Response(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}
