import { exportMarkdown } from 'heroui-editor';
import type { LexicalEditor } from 'lexical';
import { type FormEvent, useRef, useState } from 'react';
import { type FeedbackError, submitFeedback } from './feedback-api.ts';

export function useFeedbackForm(locale: string) {
  const editor = useRef<LexicalEditor | null>(null);
  const [email, setEmail] = useState('');
  const [pending, setPending] = useState(false);
  const [received, setReceived] = useState(false);
  const [error, setError] = useState<FeedbackError | null>(null);
  const submitting = useRef(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting.current || received) return;
    if (
      email.trim().length > 254 ||
      !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email.trim())
    ) {
      setError('invalidEmail');
      return;
    }
    const body = editor.current ? exportMarkdown(editor.current) : '';
    if (!body.trim() || body.length > 10_000) {
      setError('invalid');
      return;
    }
    submitting.current = true;
    setPending(true);
    setError(null);
    const result = await submitFeedback(body, locale, email.trim());
    if ('received' in result) setReceived(true);
    else setError(result.error);
    submitting.current = false;
    setPending(false);
  }
  return { editor, email, setEmail, pending, received, error, submit };
}
