/** Official HeroUI Design System Web CSS import. */
import { isBundledProTheme } from './pro-themes.ts';
import { parseCssNodes, stripComments } from './theme-css-parser.ts';
import {
  type CustomThemeState,
  normalizeCustomThemeState,
  sanitizeCustomCss,
  syncTokenMapAliases,
} from './theme-editor-state.ts';
import { type ParseAccumulator, processNodes } from './theme-import-nodes.ts';
import { normalizeTokenValue, type ThemeTokenMap } from './theme-token-defs.ts';

export type ImportErrorCode = 'empty' | 'invalid' | 'no-tokens';
export type ImportWarningCode =
  | 'external-import-ignored'
  | 'unknown-pro-import';

export type ImportResult =
  | {
      ok: true;
      state: CustomThemeState;
      designSystem?: string;
      warnings: ImportWarningCode[];
    }
  | { ok: false; error: ImportErrorCode };

const IMPORT_STATEMENT =
  /@import\s+(?:url\(\s*)?(?:"([^"]*)"|'([^']*)'|([^;\s)]+))\s*\)?\s*;?/gi;

function collectImports(css: string): {
  imports: string[];
  withoutImports: string;
} {
  const imports: string[] = [];
  const withoutImports = css.replace(
    IMPORT_STATEMENT,
    (
      _match,
      dq: string | undefined,
      sq: string | undefined,
      bare: string | undefined
    ) => {
      imports.push(String(dq ?? sq ?? bare ?? '').trim());
      return '';
    }
  );
  return { imports, withoutImports };
}

const PRO_IMPORT = /^@heroui-pro\/react\/themes\/([a-z0-9][a-z0-9._-]*)$/i;

function processImports(
  imports: string[],
  acc: ParseAccumulator
): string | undefined {
  let designSystem: string | undefined;
  for (const spec of imports) {
    if (!spec) continue;
    const proMatch = spec.match(PRO_IMPORT);
    if (proMatch) {
      const name = (proMatch[1] ?? '').toLowerCase();
      designSystem = name;
      if (
        !isBundledProTheme(name) &&
        !acc.warnings.includes('unknown-pro-import')
      )
        acc.warnings.push('unknown-pro-import');
      continue;
    }
    if (
      (/^(?:https?:)?\/\//i.test(spec) || spec.startsWith('data:')) &&
      !acc.warnings.includes('external-import-ignored')
    )
      acc.warnings.push('external-import-ignored');
  }
  return designSystem;
}

function normalizeImportedMap(map: ThemeTokenMap): ThemeTokenMap {
  const normalized: ThemeTokenMap = {};
  for (const [name, value] of Object.entries(map)) {
    const normalizedValue = normalizeTokenValue(value);
    if (normalizedValue !== null) normalized[name] = normalizedValue;
  }
  syncTokenMapAliases(normalized);
  return normalized;
}

function finalizeState(acc: ParseAccumulator): CustomThemeState {
  for (const key of acc.rootKeys) {
    if (!(key in acc.dark) && key in acc.light)
      acc.dark[key] = acc.light[key] ?? '';
  }
  const light = normalizeImportedMap(acc.light);
  const dark = normalizeImportedMap(acc.dark);
  for (const key of acc.rootKeys) {
    if (!(key in dark) && key in light) dark[key] = light[key] ?? '';
  }
  syncTokenMapAliases(light);
  syncTokenMapAliases(dark);
  return normalizeCustomThemeState({
    light,
    dark,
    customCss: sanitizeCustomCss(acc.customParts.join('\n\n')),
  });
}

function hasImportContent(state: CustomThemeState): boolean {
  return (
    Object.keys(state.light).length > 0 ||
    Object.keys(state.dark).length > 0 ||
    state.customCss.length > 0
  );
}

export function parseDesignSystemCss(css: unknown): ImportResult {
  if (typeof css !== 'string' || !css.trim())
    return { ok: false, error: 'empty' };
  const { imports, withoutImports } = collectImports(css);
  const acc: ParseAccumulator = {
    light: {},
    dark: {},
    rootKeys: new Set(),
    customParts: [],
    warnings: [],
  };
  const designSystem = processImports(imports, acc);
  const nodes = parseCssNodes(stripComments(withoutImports));
  if (!nodes) return { ok: false, error: 'invalid' };
  const processed = processNodes(nodes, acc);
  const state = finalizeState(acc);
  if (!hasImportContent(state))
    return { ok: false, error: processed.handled ? 'invalid' : 'no-tokens' };
  return {
    ok: true,
    state,
    ...(designSystem ? { designSystem } : {}),
    warnings: acc.warnings,
  };
}
