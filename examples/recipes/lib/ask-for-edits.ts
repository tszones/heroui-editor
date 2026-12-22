import type { SuggestedEdit } from 'heroui-editor';
import { splitLines } from './split-lines';

/** Models make mistakes. A line that is not a complete edit is skipped. */
function readEdit(line: string): SuggestedEdit | undefined {
  try {
    const { type, targetText, afterText, text } = JSON.parse(line);
    if (type === 'insert' && afterText && text)
      return { type, afterText, text };
    if (type === 'delete' && targetText) return { type, targetText };
    if (type === 'replace' && targetText && text)
      return { type, targetText, text };
  } catch {
    // Not JSON.
  }
}

/** Hands over each edit as soon as the model has finished its line. */
export async function* askForEdits(
  text: string,
  wish: string,
  signal: AbortSignal
): AsyncGenerator<SuggestedEdit> {
  const response = await fetch('/api/revise', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, wish }),
    signal,
  });
  if (!response.ok || !response.body)
    throw new Error(`No answer (${response.status})`);

  const lines = response.body
    .pipeThrough(new TextDecoderStream())
    .pipeThrough(splitLines())
    .getReader();
  for (;;) {
    const { done, value } = await lines.read();
    if (done) return;
    const edit = readEdit(value);
    if (edit) yield edit;
  }
}
