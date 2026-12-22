import type { CSSProperties } from 'react';
import type { PackedCode } from '../lib/rehype-code-tokens.ts';

function styleOf(text: string): CSSProperties | undefined {
  if (!text) return;
  return Object.fromEntries(
    text
      .split(';')
      .filter(Boolean)
      .map((rule) => rule.split(/:(.*)/s).slice(0, 2))
  );
}

/** The markup Shiki writes, from the string `rehypeCodeTokens` made of it. */
export function CodeTokens({ code }: { code: string }) {
  const packed: PackedCode = JSON.parse(code);
  const styles = packed.styles.map(styleOf);
  let place = 0;
  return packed.lines.map((line, index) => [
    index > 0 && '\n',
    <span key={`line ${place}`} className="line">
      {line.map(([style, text]) => (
        <span key={place++} style={styles[style]}>
          {text}
        </span>
      ))}
    </span>,
  ]);
}
