import type { Token } from 'prismjs';
import Prism from './prism-global.ts';
// Import grammars here, not through a file of ours: the package promises
// bundlers that its own modules have no side effects.
// The grammars @lexical/code-prism loads for the editor, in its order.
import 'prismjs/components/prism-clike.js';
import 'prismjs/components/prism-javascript.js';
import 'prismjs/components/prism-markup.js';
import 'prismjs/components/prism-markdown.js';
import 'prismjs/components/prism-c.js';
import 'prismjs/components/prism-css.js';
import 'prismjs/components/prism-objectivec.js';
import 'prismjs/components/prism-sql.js';
import 'prismjs/components/prism-powershell.js';
import 'prismjs/components/prism-python.js';
import 'prismjs/components/prism-rust.js';
import 'prismjs/components/prism-swift.js';
import 'prismjs/components/prism-typescript.js';
import 'prismjs/components/prism-java.js';
import 'prismjs/components/prism-cpp.js';
// The five that code-highlight.ts adds.
import 'prismjs/components/prism-bash.js';
import 'prismjs/components/prism-json.js';
import 'prismjs/components/prism-jsx.js';
import 'prismjs/components/prism-tsx.js';
import 'prismjs/components/prism-yaml.js';
import type { CodeToken } from './reader-types.ts';

/** Nested tokens take the innermost type, as the editor saves them. */
function flatten(
  tokens: (string | Token)[],
  type: string | undefined,
  out: CodeToken[]
) {
  for (const token of tokens) {
    if (typeof token === 'string') out.push({ text: token, type });
    else {
      const content = Array.isArray(token.content)
        ? token.content
        : [token.content];
      flatten(content, token.type, out);
    }
  }
}

/** Colors code the way the editor does. Null for a language it cannot color. */
export function highlightCode(
  source: string,
  language: string
): CodeToken[] | null {
  const grammar = Object.hasOwn(Prism.languages, language)
    ? Prism.languages[language]
    : undefined;
  if (!grammar || typeof grammar === 'function') return null;
  const tokens: CodeToken[] = [];
  flatten(Prism.tokenize(source, grammar), undefined, tokens);
  return tokens;
}
