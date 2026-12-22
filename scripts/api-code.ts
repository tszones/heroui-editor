/** Writes types the way a reader needs them: no private names, no file paths. */
import ts from 'typescript';
import { currentCalls } from './api-names.ts';

export type Reader = {
  checker: ts.TypeChecker;
  /** Folder of the package's own source. */
  source: string;
  /** Names a reader can import and look up. */
  exported: Set<ts.Symbol>;
};

const flags =
  ts.TypeFormatFlags.NoTruncation |
  ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope;

export const oneLine = (text: string) => text.replace(/\s+/g, ' ').trim();

export function isOwn(symbol: ts.Symbol, { source }: Reader): boolean {
  return !!symbol.declarations?.some((node) =>
    node.getSourceFile().fileName.startsWith(source)
  );
}

function resolved(node: ts.Node, checker: ts.TypeChecker) {
  const symbol = checker.getSymbolAtLocation(node);
  return symbol && symbol.flags & ts.SymbolFlags.Alias
    ? checker.getAliasedSymbol(symbol)
    : symbol;
}

/** Written in this package, but not something a reader can import. */
export function isPrivate(node: ts.TypeReferenceNode, reader: Reader): boolean {
  const symbol = resolved(node.typeName, reader.checker);
  return !!symbol && !reader.exported.has(symbol) && isOwn(symbol, reader);
}

/** `Pick<Private, 'keys'>` becomes `{ keys: … }`. */
function pickedFields(node: ts.TypeReferenceNode, reader: Reader) {
  const [from] = node.typeArguments ?? [];
  if (!from || !/^(?:Pick|Omit)$/.test(node.typeName.getText())) return;
  if (!ts.isTypeReferenceNode(from) || !isPrivate(from, reader)) return;
  const fields = reader.checker.getTypeAtLocation(node).getProperties();
  return `{ ${fields
    .flatMap(({ declarations = [] }) => declarations.slice(0, 1))
    .map((field) => sourceText(field, reader))
    .join(' ')} }`;
}

/** What a private type stands for, or nothing when its name says enough. */
function meaning(node: ts.TypeReferenceNode, reader: Reader) {
  if (node.typeArguments) return pickedFields(node, reader);
  if (!isPrivate(node, reader)) return;
  const [written] = resolved(node.typeName, reader.checker)?.declarations ?? [];
  if (!written) return;
  if (ts.isTypeAliasDeclaration(written))
    return sourceText(written.type, reader);
  if (ts.isInterfaceDeclaration(written) && !written.heritageClauses)
    return `{ ${written.members.map((item) => sourceText(item, reader)).join(' ')} }`;
}

/** The text of a type in the source, with private types spelled out. */
export function sourceText(node: ts.Node, reader: Reader): string {
  const file = node.getSourceFile().text;
  const parts: string[] = [];
  let from = node.getStart();
  const visit = (child: ts.Node): void => {
    const text = ts.isTypeReferenceNode(child) && meaning(child, reader);
    if (!text) {
      ts.forEachChild(child, visit);
      return;
    }
    const alone = child === node || !/ [|&] |=>/.test(text);
    parts.push(file.slice(from, child.getStart()), alone ? text : `(${text})`);
    from = child.getEnd();
  };
  visit(node);
  return oneLine(
    [...parts, file.slice(from, node.getEnd())]
      .join('')
      .replace(/\/\*[\s\S]*?\*\//g, '')
  )
    .replace(/^\| /, '')
    .replace(/([:<(]) \| /g, '$1 ')
    .replace(/([(<]) /g, '$1')
    .replace(/,? ([)>])/g, '$1');
}

/** The compiler's own order changes with edits elsewhere in the source. */
const steady = (text: string) =>
  text
    .replaceAll('"', "'")
    .replace(/'[^']*'(?: \| '[^']*')+/g, (choices) =>
      choices.split(' | ').toSorted().join(' | ')
    );

const bare = (text: string) =>
  text.replace(/^\((\([^()]*\) => [^()|]*)\)$/, '$1');

/** One field of a union: what its variants allow, each written once. */
export function eitherType(known: string, other: string): string {
  if (other === 'never' || bare(known) === bare(other)) return known;
  if (known === 'never') return other;
  return known.split(' | ').includes(other) ? known : `${known} | ${other}`;
}

/** A type nobody wrote down, as the compiler sees it. */
function inferredText(type: ts.Type, node: ts.Node, { checker }: Reader) {
  const near = checker.typeToString(
    type,
    node,
    ts.TypeFormatFlags.NoTruncation
  );
  // A type from a file that is not imported here is written `import("/path")`.
  const text = near.includes('import(')
    ? checker.typeToString(type, undefined, flags)
    : near;
  return steady(oneLine(text).replace(/ \| undefined$/, ''));
}

function typeText(symbol: ts.Symbol, node: ts.Node, reader: Reader): string {
  const isWritten =
    ts.isPropertySignature(node) || ts.isVariableDeclaration(node);
  // `block: Block` inside a generic type says nothing; the value does.
  const isGeneric =
    isWritten &&
    node.type !== undefined &&
    !!(
      reader.checker.getTypeAtLocation(node.type).flags &
      ts.TypeFlags.TypeParameter
    );
  return isWritten && node.type && !isGeneric
    ? sourceText(node.type, reader)
    : inferredText(
        reader.checker.getTypeOfSymbolAtLocation(symbol, node),
        node,
        reader
      );
}

function fieldNames(type: ts.Type): string {
  const names = type.getProperties().map(({ name }) => name);
  return `{ ${names.slice(0, 32).join(', ')}${names.length > 32 ? ', …' : ''} }`;
}

/** A field that is itself a table of labels shows which labels it has. */
export function memberText(symbol: ts.Symbol, node: ts.Node, reader: Reader) {
  const text = typeText(symbol, node, reader);
  if (text.length <= 160 && !text.startsWith('typeof ')) return text;
  const type = reader.checker.getTypeOfSymbolAtLocation(symbol, node);
  const isTable =
    type.flags & ts.TypeFlags.Object && type.getCallSignatures().length === 0;
  return isTable ? fieldNames(type) : text;
}

/** Long lists and tables are shown by their shape. */
export function constantText(symbol: ts.Symbol, node: ts.Node, reader: Reader) {
  const text = typeText(symbol, node, reader);
  if (text.length <= 120) return text;
  const { checker } = reader;
  const type = checker.getTypeOfSymbolAtLocation(symbol, node);
  if (!(type.flags & ts.TypeFlags.Object))
    return checker.typeToString(checker.getBaseTypeOfLiteralType(type));
  const item = checker.getIndexTypeOfType(type, ts.IndexKind.Number);
  if (!item) return fieldNames(type);
  const named = [...reader.exported].find(
    (other) =>
      other.flags & ts.SymbolFlags.TypeAlias &&
      checker.getDeclaredTypeOfSymbol(other) === item
  );
  return `readonly ${named?.name ?? fieldNames(item)}[]`;
}

function parameter(item: ts.ParameterDeclaration, reader: Reader): string {
  const name = ts.isIdentifier(item.name) ? item.name.text : 'options';
  const rest = item.dotDotDotToken ? '...' : '';
  const type = item.type
    ? sourceText(item.type, reader)
    : inferredText(reader.checker.getTypeAtLocation(item), item, reader);
  if (item.initializer && ts.isIdentifier(item.name))
    return `${name}: ${type} = ${oneLine(item.initializer.getText())}`;
  const optional = item.questionToken || item.initializer ? '?' : '';
  return `${rest}${name}${optional}: ${type}`;
}

export function signature(name: string, type: ts.Type, reader: Reader): string {
  return currentCalls(type)
    .map((call) => {
      const node = call.getDeclaration();
      const typed = node.typeParameters?.map((item) => item.getText()) ?? [];
      const generic = typed.length > 0 ? `<${typed.join(', ')}>` : '';
      const given = node.parameters.map((item) => parameter(item, reader));
      const result = node.type
        ? sourceText(node.type, reader)
        : inferredText(call.getReturnType(), node, reader);
      return `${name}${generic}(${given.join(', ')}): ${result}`;
    })
    .join('\n');
}

export function typeCode(name: string, symbol: ts.Symbol, reader: Reader) {
  const node = symbol.declarations?.find(ts.isTypeAliasDeclaration);
  if (!node) return `interface ${name}`;
  const generic = node.typeParameters?.map((item) => item.getText()) ?? [];
  const given = generic.length > 0 ? `<${generic.join(', ')}>` : '';
  const text = sourceText(node.type, reader);
  const type = reader.checker.getDeclaredTypeOfSymbol(symbol);
  const isList = type.isUnion() && type.types.every((part) => part.isLiteral());
  // Each value by itself: the compiler writes the name of a private part.
  const values = () =>
    steady(
      type.isUnion()
        ? type.types
            .map((part) => reader.checker.typeToString(part))
            .join(' | ')
        : ''
    );
  return `type ${name}${given} = ${isList && /typeof |</.test(text) ? values() : text}`;
}
