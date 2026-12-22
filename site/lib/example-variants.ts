import ts from 'typescript';
import { exampleVariantKey, type PreviewOptions } from './example-options.ts';

type SourceEdit = { start: number; end: number; text: string };

/** Extract finite options from the executable example instead of a second registry. */
export function controlledExampleVariants(code: string) {
  const file = ts.createSourceFile(
    'example.tsx',
    code,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );
  const controls = readOptions(file);
  if (!controls) return undefined;
  const names = Object.keys(controls);
  if (names.length === 0 || names.length > 6)
    throw new Error('Use one to six boolean preview options');
  const variants = Object.fromEntries(
    Array.from({ length: 2 ** names.length }, (_, mask) => {
      const values = Object.fromEntries(
        names.map((name, index) => [name, Boolean(mask & (1 << index))])
      );
      return [
        exampleVariantKey(controls, values),
        renderVariant(file, controls, values),
      ];
    })
  );
  return { controls, variants };
}

function isOptionsDeclaration(node: ts.Node): node is ts.VariableStatement {
  return (
    ts.isVariableStatement(node) &&
    node.declarationList.declarations.some(
      (item) =>
        ts.isIdentifier(item.name) && item.name.text === 'previewOptions'
    )
  );
}

function readOptions(file: ts.SourceFile) {
  const declaration = file.statements
    .filter(isOptionsDeclaration)
    .flatMap((statement) => [...statement.declarationList.declarations])
    .find(
      (item) =>
        ts.isIdentifier(item.name) && item.name.text === 'previewOptions'
    );
  if (!declaration) return undefined;
  if (
    !declaration.initializer ||
    !ts.isObjectLiteralExpression(declaration.initializer)
  ) {
    throw new Error('previewOptions must be an object of boolean defaults');
  }
  const controls: PreviewOptions = {};
  for (const item of declaration.initializer.properties) {
    if (
      !ts.isPropertyAssignment(item) ||
      !ts.isIdentifier(item.name) ||
      ![ts.SyntaxKind.TrueKeyword, ts.SyntaxKind.FalseKeyword].includes(
        item.initializer.kind
      )
    ) {
      throw new Error('previewOptions supports named boolean values only');
    }
    controls[item.name.text] =
      item.initializer.kind === ts.SyntaxKind.TrueKeyword;
  }
  return controls;
}

/** Replace AST-located ranges without reprinting or flattening the example's JSX. */
function renderVariant(
  file: ts.SourceFile,
  defaults: PreviewOptions,
  values: PreviewOptions
) {
  const edits: SourceEdit[] = [];
  const visit = (node: ts.Node) => {
    if (isOptionsDeclaration(node))
      edits.push({ start: node.getFullStart(), end: node.end, text: '' });
    if (ts.isImportDeclaration(node)) {
      const cleaned = cleanTypeImport(node);
      if (cleaned !== node)
        edits.push({
          start: node.getStart(file),
          end: node.end,
          text: ts
            .createPrinter()
            .printNode(ts.EmitHint.Unspecified, cleaned, file),
        });
    }
    if (
      ts.isFunctionDeclaration(node) &&
      node.parameters.some(
        (param) => ts.isIdentifier(param.name) && param.name.text === 'props'
      )
    ) {
      if (node.parameters.length !== 1)
        throw new Error('Controlled examples must take only a props parameter');
      edits.push({
        start: node.parameters.pos,
        end: node.parameters.end,
        text: '',
      });
    }
    if (
      ts.isJsxSpreadAttribute(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 'props'
    ) {
      edits.push(literalPropsEdit(file, node, defaults, values));
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  let code = file.text;
  for (const edit of edits.sort((left, right) => right.start - left.start)) {
    code = code.slice(0, edit.start) + edit.text + code.slice(edit.end);
  }
  return code.replace(/\n{3,}/g, '\n\n').trimEnd();
}

function literalPropsEdit(
  file: ts.SourceFile,
  node: ts.JsxSpreadAttribute,
  defaults: PreviewOptions,
  values: PreviewOptions
): SourceEdit {
  const start = node.getStart(file);
  const lineStart = file.text.lastIndexOf('\n', start) + 1;
  const lineEnd = file.text.indexOf('\n', node.end);
  const indent = file.text.slice(lineStart, start);
  const props = Object.entries(values)
    .filter(([name, value]) => value !== defaults[name])
    .map(([name, value]) => (value ? name : `${name}={false}`));
  if (
    props.length === 0 &&
    indent.trim() === '' &&
    lineEnd !== -1 &&
    file.text.slice(node.end, lineEnd).trim() === ''
  ) {
    return { start: lineStart, end: lineEnd + 1, text: '' };
  }
  return { start, end: node.end, text: props.join(`\n${indent}`) };
}

function cleanTypeImport(node: ts.ImportDeclaration) {
  const clause = node.importClause;
  if (!clause?.namedBindings || !ts.isNamedImports(clause.namedBindings))
    return node;
  const imports = clause.namedBindings.elements.filter(
    (item) => !(item.isTypeOnly && item.name.text === 'EditorProps')
  );
  if (imports.length === clause.namedBindings.elements.length) return node;
  return ts.factory.updateImportDeclaration(
    node,
    node.modifiers,
    ts.factory.updateImportClause(
      clause,
      clause.isTypeOnly,
      clause.name,
      ts.factory.updateNamedImports(clause.namedBindings, imports)
    ),
    node.moduleSpecifier,
    node.attributes
  );
}
