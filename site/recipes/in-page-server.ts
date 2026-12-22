/** Answers after a moment, the way a server would, without leaving the page. */
export async function answer<T>(work: () => T | Promise<T>): Promise<T> {
  await new Promise((done) => setTimeout(done, 400));
  return work();
}
