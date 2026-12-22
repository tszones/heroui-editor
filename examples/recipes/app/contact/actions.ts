'use server';

import { documentStats } from 'heroui-editor/reader';
import { type ContactState, maxCharacters } from '../../lib/contact';

export async function sendMessage(
  _previous: ContactState,
  form: FormData
): Promise<ContactState> {
  const subject = String(form.get('subject') ?? '').trim();
  const message = String(form.get('message') ?? '');
  const { characters } = documentStats(message);

  const errors: Record<string, string> = {};
  if (!subject) errors.subject = 'Enter a subject.';
  if (characters === 0) errors.message = 'Write a message.';
  if (characters > maxCharacters)
    errors.message = `Keep the message under ${maxCharacters} characters.`;
  if (Object.keys(errors).length > 0) return { errors };

  // Store or send it here. `message` is the editor's JSON as a string.
  return { sent: { subject, message } };
}
