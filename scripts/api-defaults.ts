/** Finds the default of each prop where the source applies it. */
import ts from 'typescript';
import { isOwn, oneLine, type Reader } from './api-code.ts';

/** For each type, `{ side = 'top' }: PanelProps` gives `side` its default. */
export type Defaults = Map<ts.Symbol, Map<string, string>>;

function mentioned(node: ts.Node, reader: Reader): ts.Symbol[] {
  const found: ts.Symbol[] = [];
  const visit = (child: ts.Node) => {
    if (ts.isTypeReferenceNode(child)) {
      const symbol = reader.checker.getSymbolAtLocation(child.typeName);
      if (symbol)
        found.push(
          symbol.flags & ts.SymbolFlags.Alias
            ? reader.checker.getAliasedSymbol(symbol)
            : symbol
        );
    }
    ts.forEachChild(child, visit);
  };
  visit(node);
  return found.filter((symbol) => isOwn(symbol, reader));
}

export function patternDefaults(pattern: ts.ObjectBindingPattern) {
  const found = new Map<string, string>();
  for (const { name, propertyName, initializer } of pattern.elements)
    if (initializer)
      found.set(
        (propertyName ?? name).getText(),
        oneLine(initializer.getText())
      );
  return found;
}

/** Two different defaults for one field are left out, so a person decides. */
export function readDefaults(program: ts.Program, reader: Reader): Defaults {
  const found: Defaults = new Map();
  const add = (type: ts.Symbol, values: Map<string, string>) => {
    const known = found.get(type) ?? new Map<string, string>();
    for (const [name, value] of values)
      known.set(
        name,
        known.has(name) && known.get(name) !== value ? '' : value
      );
    found.set(type, known);
  };
  const visit = (node: ts.Node) => {
    if (ts.isParameter(node) && ts.isObjectBindingPattern(node.name)) {
      const values = patternDefaults(node.name);
      if (node.type && values.size > 0)
        for (const type of mentioned(node.type, reader)) add(type, values);
    }
    ts.forEachChild(node, visit);
  };
  for (const file of program.getSourceFiles())
    if (file.fileName.startsWith(reader.source)) visit(file);
  return found;
}
