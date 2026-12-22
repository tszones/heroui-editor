import { stat } from 'node:fs/promises';
import { join, relative } from 'node:path';

/** Monorepo location of the editor package. Absent in the public export. */
export const EDITOR_PACKAGE_DIRECTORY = 'packages/heroui-editor';

/** Message catalogs, relative to the editor package root. */
export const MESSAGE_DIRECTORY = 'site/i18n/messages';

export type EditorPackageLayout = {
  /** Directory that contains `site/` and `src/`. */
  packageRoot: string;
  /**
   * Prefix for reported paths. Empty when `root` is already the package root
   * (public export, or a caller that passed `packages/heroui-editor`).
   */
  displayPrefix: string;
};

/**
 * Accepts either the monorepo root or the editor package root.
 * The public export has no `packages/heroui-editor/` segment: `site/` and
 * `src/` sit at the repository root.
 */
export async function resolveEditorPackageLayout(
  root: string
): Promise<EditorPackageLayout> {
  const normalized = stripTrailingSeparators(root);
  if (await directoryExists(join(normalized, MESSAGE_DIRECTORY))) {
    return { packageRoot: normalized, displayPrefix: '' };
  }
  const nested = join(normalized, EDITOR_PACKAGE_DIRECTORY);
  if (await directoryExists(join(nested, MESSAGE_DIRECTORY))) {
    return {
      packageRoot: nested,
      displayPrefix: relative(normalized, nested).split('\\').join('/'),
    };
  }
  return { packageRoot: normalized, displayPrefix: '' };
}

export function editorIssuePath(
  layout: EditorPackageLayout,
  packageRelativePath: string
): string {
  return layout.displayPrefix
    ? `${layout.displayPrefix}/${packageRelativePath}`
    : packageRelativePath;
}

function stripTrailingSeparators(root: string): string {
  const stripped = root.replace(/[/\\]+$/, '');
  return stripped.length > 0 ? stripped : root;
}

async function directoryExists(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
}
