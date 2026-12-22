/** Text arrives in pieces of any size. This passes on whole lines. */
export function splitLines() {
  let rest = '';
  return new TransformStream<string, string>({
    transform(piece, controller) {
      const lines = (rest + piece).split('\n');
      rest = lines.pop() ?? '';
      for (const line of lines) controller.enqueue(line);
    },
    flush(controller) {
      if (rest) controller.enqueue(rest);
    },
  });
}
