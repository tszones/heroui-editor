/** Finds what the package exports. */
import { join } from 'node:path';
import ts from 'typescript';

/** What `import … from` finds, taken from `exports` in package.json. */
export function entryPoints(
  exports: Record<string, string | { types?: string }>
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(exports).flatMap(([path, target]) =>
      typeof target === 'object' && target.types
        ? [[`heroui-editor${path.slice(1)}`, target.types]]
        : []
    )
  );
}

export interface PublicName {
  symbol: ts.Symbol;
  from: string[];
  /** `export { /** @deprecated … *\/ name }`: the export is old, not the code. */
  old?: ts.JSDocTagInfo;
}

const isOld = ({ name }: ts.JSDocTagInfo) => name === 'deprecated';

/** The ways to call a function that are not old, or all when every one is. */
export function currentCalls(type: ts.Type): readonly ts.Signature[] {
  const calls = type.getCallSignatures();
  const current = calls.filter((call) => !call.getJsDocTags().some(isOld));
  return current.length > 0 ? current : calls;
}

/** A function is old when no way to call it is left. */
export function oldTag(symbol: ts.Symbol, checker: ts.TypeChecker) {
  const node = symbol.valueDeclaration;
  const calls =
    node && ts.isFunctionDeclaration(node)
      ? currentCalls(checker.getTypeOfSymbolAtLocation(symbol, node))
      : [];
  if (calls.some((call) => !call.getJsDocTags().some(isOld))) return;
  return symbol.getJsDocTags(checker).find(isOld);
}

/**
 * Where a name is written down. Parts that load on demand are exported as
 * `export const name = _name`, and the comment stays with the original.
 */
function original(checker: ts.TypeChecker, item: ts.Symbol): ts.Symbol {
  const isAlias = item.flags & ts.SymbolFlags.Alias;
  const symbol = isAlias ? checker.getAliasedSymbol(item) : item;
  const written = symbol.valueDeclaration;
  if (!written || !ts.isVariableDeclaration(written)) return symbol;
  // An old name for a value looks the same, and is not the value.
  if (symbol.getJsDocTags(checker).some(isOld)) return symbol;
  const { initializer } = written;
  if (!initializer || !ts.isIdentifier(initializer)) return symbol;
  const source = checker.getSymbolAtLocation(initializer);
  return source ? original(checker, source) : symbol;
}

/** Every exported name, with what it stands for and where it comes from. */
export function publicSymbols(root: string, entries: Record<string, string>) {
  const { config } = ts.readConfigFile(
    join(root, 'tsconfig.json'),
    ts.sys.readFile
  );
  const { options } = ts.parseJsonConfigFileContent(config, ts.sys, root);
  const files = Object.values(entries).map((file) => join(root, file));
  const program = ts.createProgram(files, { ...options, noEmit: true });
  const checker = program.getTypeChecker();
  const names = new Map<string, PublicName>();
  for (const [from, file] of Object.entries(entries)) {
    const source = program.getSourceFile(join(root, file));
    const module = source && checker.getSymbolAtLocation(source);
    if (!module) throw new Error(`${file} exports nothing`);
    for (const item of checker.getExportsOfModule(module)) {
      const symbol = original(checker, item);
      const isAlias = item.flags & ts.SymbolFlags.Alias;
      const old = isAlias ? oldTag(item, checker) : undefined;
      const known = names.get(item.name);
      // A name that moved is only listed where it lives now.
      if (!known || (known.old && !old))
        names.set(item.name, { symbol, from: [from], old });
      else if (!old || known.old) known.from.push(from);
    }
  }
  return { program, checker, names };
}
