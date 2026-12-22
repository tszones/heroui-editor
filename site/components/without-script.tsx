/**
 * The editor itself needs JavaScript. Readers and crawlers without it get what
 * the page is about, and the code behind the demo when there is any.
 */
export function WithoutScript({ text, code }: { text: string; code?: string }) {
  return (
    <noscript>
      <p>{text}</p>
      {code ? (
        <pre>
          <code>{code}</code>
        </pre>
      ) : null}
    </noscript>
  );
}
