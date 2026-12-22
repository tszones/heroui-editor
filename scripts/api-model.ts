/** Reads every public name, with its props and defaults, from the source. */
import { join } from 'node:path';
import ts from 'typescript';
import type { ApiEntry, ApiKind, ApiMember } from '../site/lib/api-types.ts';
import {
  constantText,
  eitherType,
  isOwn,
  isPrivate,
  memberText,
  oneLine,
  type Reader,
  signature,
  typeCode,
} from './api-code.ts';
import {
  type Defaults,
  patternDefaults,
  readDefaults,
} from './api-defaults.ts';
import { oldTag, publicSymbols } from './api-names.ts';

const readable = (parts: ts.SymbolDisplayPart[] | undefined) =>
  oneLine(ts.displayPartsToString(parts)).replace(/\{@link ([^}]+)\}/g, '`$1`');

function documentation(symbol: ts.Symbol, { checker }: Reader) {
  const text = readable(symbol.getDocumentationComment(checker));
  const old = oldTag(symbol, checker);
  return {
    ...(text ? { text } : {}),
    ...(old ? { deprecated: readable(old.text) } : {}),
  };
}

/** `@default true` in the comment, with or without backticks. */
function taggedDefault(symbol: ts.Symbol, { checker }: Reader) {
  const tag = symbol
    .getJsDocTags(checker)
    .find(({ name }) => name === 'default');
  return tag && readable(tag.text).replace(/^`(.*)`$/, '$1');
}

/** The interface or type a field is written in, when it is not the entry. */
function writtenIn(node: ts.Declaration): ts.Identifier | undefined {
  let parent: ts.Node = node.parent;
  while (!ts.isSourceFile(parent)) {
    if (ts.isInterfaceDeclaration(parent) || ts.isTypeAliasDeclaration(parent))
      return parent.name;
    parent = parent.parent;
  }
}

/** The function's own defaults come before those of code it passes props to. */
function ownDefaults(symbol: ts.Symbol): Map<string, string> {
  const patterns = (symbol.declarations ?? [])
    .filter(ts.isFunctionDeclaration)
    .flatMap((node) => node.parameters.map(({ name }) => name))
    .filter(ts.isObjectBindingPattern);
  return new Map(patterns.flatMap((name) => [...patternDefaults(name)]));
}

type Context = Reader & { defaults: Defaults };

/** The parts of a union, or the type itself. */
function inSourceOrder(type: ts.Type, { checker }: Reader): ts.Type[] {
  if (!type.isUnion()) return [type];
  const place = (part: ts.Type) => {
    const node = part.symbol?.declarations?.[0];
    const written = node && `${node.getSourceFile().fileName}:${node.pos}`;
    return `${written} ${checker.typeToString(part)}`;
  };
  return type.types.toSorted((a, b) =>
    place(a).localeCompare(place(b), 'en', { numeric: true })
  );
}

function members(
  type: ts.Type,
  owner: string,
  reader: Context,
  own = new Map<string, string>()
): ApiMember[] {
  const found = new Map<string, ApiMember>();
  for (const part of inSourceOrder(type, reader))
    for (const symbol of part.getProperties()) {
      const [node] = symbol.declarations ?? [];
      if (!node || !isOwn(symbol, reader)) continue;
      const text = memberText(symbol, node, reader);
      const known = found.get(symbol.name);
      if (known) {
        known.type = eitherType(known.type, text);
        if (symbol.flags & ts.SymbolFlags.Optional) known.optional = true;
        continue;
      }
      const home = writtenIn(node);
      const from = home?.text;
      const value =
        taggedDefault(symbol, reader) ??
        own.get(symbol.name) ??
        [
          type.aliasSymbol,
          type.symbol,
          home && reader.checker.getSymbolAtLocation(home),
        ]
          .map((place) => place && reader.defaults.get(place)?.get(symbol.name))
          .find(Boolean);
      found.set(symbol.name, {
        name: symbol.name,
        type: text,
        ...(symbol.flags & ts.SymbolFlags.Optional ? { optional: true } : {}),
        ...(value ? { default: value } : {}),
        ...documentation(symbol, reader),
        ...(from && from !== owner ? { from } : {}),
      });
    }
  return [...found.values()];
}

/** Methods a class adds; the ones it changes belong to Lexical. */
function methods(symbol: ts.Symbol, reader: Reader): ApiMember[] {
  const type = reader.checker.getDeclaredTypeOfSymbol(symbol);
  const inherited = new Set(
    (type.getBaseTypes() ?? []).flatMap((base) =>
      base.getProperties().map(({ name }) => name)
    )
  );
  return type.getProperties().flatMap((method) => {
    const [node] = method.declarations ?? [];
    if (!node || !ts.isMethodDeclaration(node) || !isOwn(method, reader))
      return [];
    if (method.name.startsWith('__') || inherited.has(method.name)) return [];
    const call = reader.checker.getTypeOfSymbolAtLocation(method, node);
    return {
      name: method.name,
      type: signature('', call, reader).replace('): ', ') => '),
      ...documentation(method, reader),
    };
  });
}

function kindOf(name: string, symbol: ts.Symbol, type: ts.Type): ApiKind {
  if (symbol.flags & ts.SymbolFlags.Class) return 'class';
  if (symbol.flags & (ts.SymbolFlags.Interface | ts.SymbolFlags.TypeAlias))
    return 'type';
  if (type.getCallSignatures().length === 0) return 'constant';
  if (/^use[A-Z]/.test(name)) return 'hook';
  return /^[A-Z][a-z]/.test(name) ? 'component' : 'function';
}

function hasFields(type: ts.Type): boolean {
  return (type.isUnion() ? type.types : [type]).every(
    (part) =>
      part.flags & ts.TypeFlags.Object && part.getCallSignatures().length === 0
  );
}

/** `Omit<Private, 'key'> & …`: only its fields can be shown. */
function hidesParts(node: ts.IntersectionTypeNode, reader: Reader): boolean {
  return node.types
    .filter(ts.isTypeReferenceNode)
    .some((part) =>
      [part, ...(part.typeArguments ?? [])].some(
        (name) => ts.isTypeReferenceNode(name) && isPrivate(name, reader)
      )
    );
}

function typeDetails(name: string, symbol: ts.Symbol, reader: Context) {
  const type = reader.checker.getDeclaredTypeOfSymbol(symbol);
  const alias = symbol.declarations?.find(ts.isTypeAliasDeclaration)?.type;
  const isWrapper =
    alias &&
    (ts.isMappedTypeNode(alias) ||
      (ts.isTypeReferenceNode(alias) && !isPrivate(alias, reader)));
  const isBuilt =
    alias && ts.isIntersectionTypeNode(alias) && hidesParts(alias, reader);
  const fields =
    (hasFields(type) && !isWrapper) || isBuilt
      ? members(type, name, reader)
      : [];
  if (fields.length > 0) return { members: fields };
  const code = typeCode(name, symbol, reader);
  // `keyof typeof x` says nothing about an `x` that is not public.
  const known = [...reader.exported].map((other) => other.name);
  const values = [...code.matchAll(/\btypeof (\w+)/g)].map(
    ([, value]) => value
  );
  return values.every((value) => known.includes(value)) ? { code } : {};
}

/** A result without a name of its own is listed field by field. */
function callDetails(name: string, type: ts.Type, reader: Context) {
  const code = signature(name, type, reader);
  const result = type.getCallSignatures()[0]?.getReturnType();
  const isNamed = !result || result.aliasSymbol || !/\): \{/.test(code);
  return isNamed
    ? { code }
    : {
        code: code.replace(/\): \{.*$/, '): object'),
        members: members(result, name, reader),
      };
}

function details(name: string, symbol: ts.Symbol, reader: Context) {
  const { checker } = reader;
  const [node] = symbol.declarations ?? [];
  if (!node) throw new Error(`${name} has no declaration`);
  const type = checker.getTypeOfSymbolAtLocation(symbol, node);
  const kind = kindOf(name, symbol, type);
  if (kind === 'class') return { kind, members: methods(symbol, reader) };
  if (kind === 'type') return { kind, ...typeDetails(name, symbol, reader) };
  if (kind === 'constant')
    return { kind, code: `${name}: ${constantText(symbol, node, reader)}` };
  if (kind !== 'component') return { kind, ...callDetails(name, type, reader) };
  const props = type.getCallSignatures()[0]?.parameters[0];
  const taken = props && checker.getTypeOfSymbolAtLocation(props, node);
  const own = ownDefaults(symbol);
  return {
    kind,
    members: taken ? members(taken, name, reader, own) : [],
    ...(taken?.getProperty('onClick') ? { isElement: true } : {}),
  };
}

/** One entry for each public name, sorted, with every place it comes from. */
export function readApi(root: string, entries: Record<string, string>) {
  const { program, checker, names } = publicSymbols(root, entries);
  const exported = new Set([...names.values()].map(({ symbol }) => symbol));
  // TypeScript names files with forward slashes on Windows too.
  const source = join(root, 'src/').replaceAll('\\', '/');
  const code = { checker, source, exported };
  const reader = { ...code, defaults: readDefaults(program, code) };
  return [...names]
    .map(([name, { symbol, from, old }]): ApiEntry => {
      if (!isOwn(symbol, reader)) return { name, kind: 'lexical', from };
      const { kind, ...rest } = details(name, symbol, reader);
      const text = documentation(symbol, reader);
      const deprecated = old && { deprecated: readable(old.text) };
      return { name, kind, from, ...text, ...deprecated, ...rest };
    })
    .sort((a, b) => (a.name < b.name ? -1 : 1));
}
