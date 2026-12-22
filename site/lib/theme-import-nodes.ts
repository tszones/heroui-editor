import {
  type CssNode,
  type Declaration,
  parseCssNodes,
  parseDeclarations,
  splitTopLevel,
  stripComments,
} from './theme-css-parser.ts';
import type { ImportWarningCode } from './theme-editor-import.ts';
import {
  normalizeTokenValue,
  type ThemeTokenMap,
  type ThemeTokenMode,
} from './theme-token-defs.ts';

export interface ParseAccumulator {
  light: ThemeTokenMap;
  dark: ThemeTokenMap;
  rootKeys: Set<string>;
  customParts: string[];
  warnings: ImportWarningCode[];
}

function classifySelector(
  selector: string
): { mode: ThemeTokenMode; root: boolean } | null {
  const normalized = selector.trim();
  if (!normalized) return null;
  const isRoot = normalized === ':root' || normalized === 'html';
  const dark =
    /\.(?:dark|[a-z0-9._-]+-dark)(?![a-z0-9_-])/i.test(normalized) ||
    /\[data-theme\s*=\s*["']?[^"'\]]*dark["']?\]/i.test(normalized);
  const light =
    /\.(?:light|default|[a-z0-9._-]+-light)(?![a-z0-9_-])/i.test(normalized) ||
    /\[data-theme\s*=\s*["']?[^"'\]]*(?:light|default)["']?\]/i.test(
      normalized
    );
  if (dark && light) return null;
  if (dark) return { mode: 'dark', root: isRoot };
  if (light) return { mode: 'light', root: isRoot };
  if (isRoot) return { mode: 'light', root: true };
  return null;
}

function classifyRule(
  prelude: string
): { mode: ThemeTokenMode; root: boolean } | null {
  const selectors = splitTopLevel(prelude, ',')
    .map((selector) => selector.trim())
    .filter(Boolean);
  if (selectors.length === 0) return null;
  let mode: ThemeTokenMode | null = null;
  let root = false;
  for (const selector of selectors) {
    const classified = classifySelector(selector);
    if (!classified) return null;
    if (mode && mode !== classified.mode) return null;
    mode = classified.mode;
    if (classified.root) root = true;
  }
  return mode ? { mode, root } : null;
}

function leftoverRule(prelude: string, leftover: Declaration[]): string {
  const body = leftover
    .map((item) => `  ${item.property}: ${item.value};`)
    .join('\n');
  return `${prelude} {\n${body}\n}`;
}

function processTokenRule(node: CssNode, acc: ParseAccumulator): boolean {
  const classified = classifyRule(node.prelude);
  const declarations =
    classified && node.body !== undefined ? parseDeclarations(node.body) : null;
  if (!classified || !declarations) return false;
  const map = classified.mode === 'light' ? acc.light : acc.dark;
  const leftover: Declaration[] = [];
  for (const declaration of declarations) {
    const property = declaration.property;
    if (property.startsWith('--')) {
      const value = normalizeTokenValue(declaration.value);
      if (value !== null) {
        map[property] = value;
        if (classified.mode === 'light' && classified.root)
          acc.rootKeys.add(property);
      }
    } else if (property.toLowerCase() !== 'color-scheme') {
      leftover.push(declaration);
    }
  }
  if (leftover.length > 0)
    acc.customParts.push(leftoverRule(node.prelude, leftover));
  return true;
}

function processLayer(node: CssNode, acc: ParseAccumulator): boolean {
  const inner = parseCssNodes(stripComments(node.body ?? ''));
  if (!inner || inner.length === 0) {
    acc.customParts.push(node.raw);
    return false;
  }
  const before = acc.customParts.length;
  const nested = processNodes(inner, acc);
  const added = acc.customParts.splice(before);
  if (added.length > 0)
    acc.customParts.push(`${node.prelude} {\n${added.join('\n\n')}\n}`);
  return nested.handled;
}

export function processNodes(
  nodes: CssNode[],
  acc: ParseAccumulator
): { handled: boolean } {
  let handledAny = false;
  for (const node of nodes) {
    if (node.kind === 'statement' || node.body === undefined) {
      if (/^@(?:charset|import)\b/i.test(node.prelude)) continue;
      if (node.raw) acc.customParts.push(node.raw);
      continue;
    }
    if (node.kind === 'rule') {
      if (processTokenRule(node, acc)) {
        handledAny = true;
        continue;
      }
      if (node.raw) acc.customParts.push(node.raw);
      continue;
    }
    const name = node.prelude.match(/^@([a-zA-Z-]+)/)?.[1]?.toLowerCase();
    if (name === 'layer') {
      if (processLayer(node, acc)) handledAny = true;
    } else {
      acc.customParts.push(node.raw);
    }
  }
  return { handled: handledAny };
}
