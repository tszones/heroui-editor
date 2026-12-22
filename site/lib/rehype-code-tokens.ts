import type { HastNode } from './rehype-heading-ids.ts';

/** Highlighted code: each token is the place of its style, then its text. */
export type PackedCode = {
  styles: string[];
  lines: [style: number, text: string][][];
};

const customProperties = /^(?:--[\w-]+:[^;]+(?:;|$))*$/;

function packLine(line: HastNode, styles: string[]) {
  const tokens: PackedCode['lines'][number] = [];
  for (const { tagName, properties, children = [] } of line.children ?? []) {
    const style = String(properties?.style ?? '');
    const [text] = children;
    if (tagName !== 'span' || children.length !== 1 || text.type !== 'text')
      return;
    if (!customProperties.test(style)) return;
    if (!styles.includes(style)) styles.push(style);
    tokens.push([styles.indexOf(style), text.value ?? '']);
  }
  return tokens;
}

function pack(code: HastNode): PackedCode | undefined {
  const styles: string[] = [];
  const lines: PackedCode['lines'] = [];
  for (const node of code.children ?? []) {
    if (node.type === 'text' && node.value === '\n') continue;
    if (node.tagName !== 'span' || node.properties?.class !== 'line') return;
    const line = packLine(node, styles);
    if (!line) return;
    lines.push(line);
  }
  return lines.length > 0 ? { styles, lines } : undefined;
}

/**
 * Turns the spans Shiki writes into one string for `CodeTokens`. As JSX they
 * are a call for every word: half the script of a page, and hundreds of
 * megabytes while the site is built.
 */
export function rehypeCodeTokens() {
  return (tree: HastNode) => {
    const visit = (node: HastNode) => {
      const [code] = node.children ?? [];
      const packed =
        node.tagName === 'pre' && code?.tagName === 'code' && pack(code);
      if (!packed) return node.children?.forEach(visit);
      code.children = [
        {
          type: 'mdxJsxTextElement',
          name: 'CodeTokens',
          attributes: [
            {
              type: 'mdxJsxAttribute',
              name: 'code',
              value: JSON.stringify(packed),
            },
          ],
          children: [],
        },
      ];
    };
    visit(tree);
  };
}
