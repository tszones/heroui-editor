import { saveComments } from '../../../../lib/comments';
import { PUT as saveNote } from '../../notes/[id]/route';

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { content } = await request.clone().json();
  const response = await saveNote(request, context);
  if (response.ok) {
    const { id } = await context.params;
    const added = await saveComments(id, content);
    // Tell people about new comments here, for example by email.
    for (const { author, quote } of added)
      console.info(`${author} commented on “${quote}” in ${id}`);
  }
  return response;
}
