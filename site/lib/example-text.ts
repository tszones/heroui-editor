import ts from 'typescript';
import type { Locale } from '../i18n/config.ts';
import { chineseExampleText } from '../i18n/example-text.zh-cn.ts';

function printed(node: ts.Node, text: string) {
  if (ts.isNoSubstitutionTemplateLiteral(node))
    return '`' + text.replaceAll(/\\|`|\$\{/g, '\\$&') + '`';
  const inner = text
    .replaceAll('\\', '\\\\')
    .replaceAll("'", "\\'")
    .replaceAll('\n', '\\n');
  return `'${inner}'`;
}

/** The strings of an example that the reader sees, with their place in it. */
export function exampleStrings(source: string) {
  const file = ts.createSourceFile(
    'example.tsx',
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );
  const found: ts.StringLiteralLike[] = [];
  const visit = (node: ts.Node) => {
    // Class names, module names and the like are not text.
    if (ts.isJsxAttribute(node) || ts.isImportDeclaration(node)) return;
    if (ts.isStringLiteralLike(node)) found.push(node);
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
}

/**
 * The source of an example with its sample text in the language of the page.
 * The code stays the same, so an example still exists once.
 */
export function localizedExample(id: string, source: string, locale: Locale) {
  const texts = locale === 'zh-CN' ? chineseExampleText[id] : undefined;
  if (!texts) return source;
  const unused = new Set(Object.keys(texts));
  let result = source;
  for (const node of exampleStrings(source).reverse()) {
    if (!Object.hasOwn(texts, node.text)) continue;
    unused.delete(node.text);
    result =
      result.slice(0, node.getStart()) +
      printed(node, texts[node.text]) +
      result.slice(node.end);
  }
  if (unused.size)
    throw new Error(
      `${id} no longer says ${JSON.stringify([...unused][0])}. Update site/i18n/example-text.zh-cn.ts.`
    );
  return result;
}
