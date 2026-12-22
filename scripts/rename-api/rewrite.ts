import { rewriteCode } from './code.ts';
import { plainWords, rewriteText, swap } from './words.ts';

/** Prose names a thing in backticks; example code sits in fences. */
export function rewriteDocs(source: string): string {
  return source
    .split(/(^```[^\n]*\n[\s\S]*?^```$)/m)
    .map((part) => {
      const fence = /^```(\w*)[^\n]*\n/.exec(part);
      if (!fence) return rewriteProse(part);
      if (!/^(tsx?|jsx?)$/.test(fence[1])) return rewriteText(part);
      const code = part.slice(fence[0].length, -3);
      return `${fence[0]}${rewriteCode(code)}\`\`\``;
    })
    .join('');
}

function rewriteProse(source: string): string {
  return source
    .replace(plainWords, swap)
    .replace(/`<?(SlashMenu|FloatingToolbar)>?`/g, (all, name: string) =>
      all.replace(name, swap(name))
    )
    .split('\n')
    .map((line) =>
      line
        .replaceAll('`initialState`', '`defaultValue`')
        // A trigger menu's definition is no element and keeps `ariaLabel`.
        .replaceAll(
          '`ariaLabel`',
          line.includes('`emptyContent`') ? '`ariaLabel`' : '`aria-label`'
        )
    )
    .join('\n');
}

/** Message groups in a language file: `diff` is `suggestions`. */
export function rewriteLanguage(source: string): string {
  return rewriteCode(source).replace(/^( {2})diff(?=: |,$)/gm, (_, indent) =>
    source.includes(`${indent}diff,`)
      ? `${indent}suggestions: diff`
      : `${indent}suggestions`
  );
}

export function rewrite(path: string, source: string): string {
  if (/\.mdx?$/.test(path)) return rewriteDocs(source);
  if (/\/src\/locales\//.test(path)) return rewriteLanguage(source);
  return rewriteCode(source).replace(
    /useEditorMessages\(\)\.diff\b/g,
    'useEditorMessages().suggestions'
  );
}
