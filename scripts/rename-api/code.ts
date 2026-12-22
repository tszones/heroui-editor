import ts from 'typescript';
import { ambiguous, type ElementRename, elements, propTypes } from './names.ts';
import { plainWords, rewriteText, swap, wordPattern } from './words.ts';

interface Edit {
  start: number;
  end: number;
  text: string;
}

function applyEdits(source: string, edits: Edit[]): string {
  let text = source;
  for (const { start, end, text: next } of edits.sort(
    (a, b) => b.start - a.start
  ))
    text = text.slice(0, start) + next + text.slice(end);
  return text;
}

const replace = (node: ts.Node, text: string): Edit => ({
  start: node.getStart(),
  end: node.getEnd(),
  text,
});

const quoted = (name: string) => (/^[\w$]+$/.test(name) ? name : `'${name}'`);

function renamedValue(
  attribute: ts.JsxAttribute,
  values: Readonly<Record<string, string>> | undefined
): Edit[] {
  const { initializer } = attribute;
  if (!values || !initializer || !ts.isStringLiteral(initializer)) return [];
  const next = values[initializer.text];
  return next ? [replace(initializer, `"${next}"`)] : [];
}

function elementEdits(
  node: ts.JsxOpeningElement | ts.JsxSelfClosingElement,
  { to, props = {}, values }: ElementRename
): Edit[] {
  const edits = to ? [replace(node.tagName, to)] : [];
  for (const attribute of node.attributes.properties) {
    if (!ts.isJsxAttribute(attribute)) continue;
    const name = attribute.name.getText();
    const next = props[name] ?? name;
    if (next !== name) edits.push(replace(attribute.name, next));
    edits.push(...renamedValue(attribute, values?.[next]));
  }
  return edits;
}

/** `createElement(Editor, { ariaLabel })`, which test pages use. */
function createElementEdits(node: ts.CallExpression): Edit[] {
  if (!/(^|\.)createElement$/.test(node.expression.getText())) return [];
  const [tag, given] = node.arguments;
  const rename = tag && elements[tag.getText().split('.').at(-1) ?? ''];
  if (!rename || !given || !ts.isObjectLiteralExpression(given)) return [];
  return given.properties.flatMap((property) => {
    const next = property.name && rename.props?.[property.name.getText()];
    if (!next || !property.name) return [];
    return ts.isShorthandPropertyAssignment(property)
      ? [replace(property, `${quoted(next)}: ${property.name.getText()}`)]
      : [replace(property.name, quoted(next))];
  });
}

/** Names inside `Pick<EditorProps, 'ariaLabel'>` and `EditorProps['…']`. */
function propTypeEdits(node: ts.Node): Edit[] {
  const [owner, keys] = ts.isIndexedAccessTypeNode(node)
    ? [node.objectType, node.indexType]
    : ts.isTypeReferenceNode(node) || ts.isExpressionWithTypeArguments(node)
      ? (node.typeArguments ?? [])
      : [];
  const props = owner && propTypes[owner.getText()];
  if (!props || !keys) return [];
  const literals = ts.isUnionTypeNode(keys) ? keys.types : [keys];
  return literals.flatMap((type) => {
    if (!ts.isLiteralTypeNode(type) || !ts.isStringLiteral(type.literal))
      return [];
    const next = props[type.literal.text];
    return next ? [replace(type, `'${next}'`)] : [];
  });
}

/** Two old names can become one, which would import it twice. */
function withoutDoubles(node: ts.NamedImports | ts.NamedExports): Edit[] {
  const seen = new Set<string>();
  const kept: string[] = [];
  for (const element of node.elements) {
    const text = element
      .getText()
      .replace(plainWords, swap)
      .replace(/[\w$]+/g, (word) => elements[word]?.to ?? word)
      .replace(/^((?:type )?)([\w$]+) as \2$/, '$1$2');
    if (seen.has(text)) continue;
    seen.add(text);
    kept.push(text);
  }
  return kept.length === node.elements.length
    ? []
    : [replace(node, `{ ${kept.join(', ')} }`)];
}

const isNameList = (node: ts.Node): node is ts.NamedImports | ts.NamedExports =>
  ts.isNamedImports(node) || ts.isNamedExports(node);

function editsFor(node: ts.Node): Edit[] {
  if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node))
    return elementEdits(node, elements[node.tagName.getText()] ?? {});
  const closed = ts.isJsxClosingElement(node) ? node.tagName : undefined;
  const listed =
    ts.isImportSpecifier(node) || ts.isExportSpecifier(node)
      ? node.name
      : undefined;
  const name = closed ?? listed;
  if (name) {
    const to = elements[name.getText()]?.to;
    return to ? [replace(name, to)] : [];
  }
  if (ts.isCallExpression(node)) return createElementEdits(node);
  return propTypeEdits(node);
}

/** Whether this file means the export, not something else of the same name. */
function ownsName(file: ts.SourceFile, name: string): boolean {
  let found = false;
  const visit = (node: ts.Node) => {
    const isListed = ts.isImportSpecifier(node) || ts.isExportSpecifier(node);
    if (
      (isListed || ts.isFunctionDeclaration(node)) &&
      node.name?.getText() === name
    )
      found = true;
    if (!found) ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
}

const parse = (text: string) =>
  ts.createSourceFile(
    'file.tsx',
    text,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );

export function rewriteCode(source: string): string {
  const names = [...ambiguous].filter((name) => source.includes(name));
  const file = names.length > 0 ? parse(source) : undefined;
  const owned = file ? names.filter((name) => ownsName(file, name)) : [];
  let text = source;
  if (owned.length > 0)
    // Not `labels.acceptAll` and `acceptAll: 'Accept all'`.
    text = text.replace(
      new RegExp(`(?<!\\.)${wordPattern(owned).source}(?!\\??:)`, 'g'),
      swap
    );
  // Lists first: a list that shrinks replaces everything inside it.
  const lists: Edit[] = [];
  const findLists = (node: ts.Node) => {
    if (isNameList(node)) lists.push(...withoutDoubles(node));
    else ts.forEachChild(node, findLists);
  };
  findLists(parse(text));
  text = applyEdits(text, lists).replace(plainWords, swap);
  const edits: Edit[] = [];
  const visit = (node: ts.Node) => {
    edits.push(...editsFor(node));
    ts.forEachChild(node, visit);
  };
  visit(parse(text));
  return rewriteText(applyEdits(text, edits));
}
