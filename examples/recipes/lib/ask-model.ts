import { splitLines } from './split-lines';

/** Streams the answer of any model with an OpenAI-compatible address. */
export async function askModel(
  system: string,
  question: string,
  signal: AbortSignal
): Promise<ReadableStream<string>> {
  const response = await fetch(`${process.env.AI_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.AI_API_KEY}`,
    },
    body: JSON.stringify({
      model: process.env.AI_MODEL,
      stream: true,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: question },
      ],
    }),
    signal,
  });
  if (!response.ok || !response.body)
    throw new Error(`The model answered ${response.status}`);

  const words = new TransformStream<string, string>({
    transform(line, controller) {
      if (!line.startsWith('data: {')) return;
      const { choices } = JSON.parse(line.slice('data: '.length));
      const text = choices?.[0]?.delta?.content;
      if (text) controller.enqueue(text);
    },
  });
  return response.body
    .pipeThrough(new TextDecoderStream())
    .pipeThrough(splitLines())
    .pipeThrough(words);
}
