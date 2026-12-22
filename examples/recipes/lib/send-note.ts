import type { Note } from './notes';

const savedHere = new Map<string, Note>();

/** The browser's Back button can bring back a page from before the last save. */
export function newestNote(id: string, note: Partial<Note>): Partial<Note> {
  const saved = savedHere.get(id);
  return saved && saved.version > (note.version ?? 0) ? saved : note;
}

export async function sendNote(
  id: string,
  note: Note,
  address = '/api/notes'
): Promise<{ version: number } | { theirs: Note }> {
  const body = JSON.stringify(note);
  const response = await fetch(`${address}/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body,
    // Finishes the last save after the tab closes. Browsers allow 64 KB.
    keepalive: new Blob([body]).size < 60_000,
  });
  if (response.status === 409) return { theirs: await response.json() };
  if (!response.ok) throw new Error(`Saving failed (${response.status})`);
  const { version } = await response.json();
  savedHere.set(id, { content: note.content, version });
  return { version };
}
