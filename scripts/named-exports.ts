import ts from 'typescript';

function declared(node: ts.Statement): (ts.Node | undefined)[] {
  if (ts.isVariableStatement(node))
    return node.declarationList.declarations.map(({ name }) => name);
  if (ts.isFunctionDeclaration(node) || ts.isClassDeclaration(node))
    return [node.name];
  return [undefined];
}

/** The names one statement exports, or null when one of them has no name. */
function namesOf(node: ts.Statement): string[] | null {
  if (ts.isExportDeclaration(node))
    return node.exportClause && ts.isNamedExports(node.exportClause)
      ? node.exportClause.elements.map(({ name }) => name.text)
      : null;
  const exported =
    ts.canHaveModifiers(node) &&
    ts
      .getModifiers(node)
      ?.some(({ kind }) => kind === ts.SyntaxKind.ExportKeyword);
  if (!exported) return [];
  const names = declared(node);
  return names.every((name) => name && ts.isIdentifier(name))
    ? names.flatMap((name) => (name && ts.isIdentifier(name) ? name.text : []))
    : null;
}

function exportedNames(path: string, code: string): string[] {
  const names = ts
    .createSourceFile(path, code, ts.ScriptTarget.Latest)
    .statements.map(namesOf);
  // Dropping an export without a word would only show in someone's app.
  if (names.includes(null) || !names.some((found) => found?.length))
    throw new Error(`${path} has an export without a plain name`);
  return names.flatMap((found) => found ?? []);
}

/**
 * Next.js with webpack rejects `export *` in a module marked 'use client'.
 * Spell the names out in the compiled entry; the source keeps its groups.
 */
export function nameExports(code: string, read: (path: string) => string) {
  return code.replace(
    /^export \* from ["']([^"']+)["'];$/gm,
    (_, path: string) =>
      `export { ${exportedNames(path, read(path)).join(', ')} } from "${path}";`
  );
}
