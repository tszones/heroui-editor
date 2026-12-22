import { readFileSync, realpathSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { freeBlocks } from './block-catalog.ts';
import { styleIds } from './component-styles.ts';
import { requiredVersion } from './panel-styles.ts';
import { publicExamplePath } from './public-examples.ts';
import {
  editorFiles,
  ownExtensions,
  registryItems,
  registryPath,
} from './registry-catalog.ts';

const site = fileURLToPath(new URL('../', import.meta.url));
const license = join(site, '../LICENSE');

/** Keep site/registry separate from the single-file examples in the gallery. */
export function registrySourcePath(file: string) {
  const path = resolve(file);
  if (
    !editorFiles.some((id) => path === join(site, 'registry', id + '.tsx')) ||
    realpathSync(path) !== path
  )
    throw new Error('Unregistered registry file: ' + basename(path));
  return path;
}

/** Copied controls bring their own icons; the basic editor only needs its toolbar. */
function usesIcons(id: string) {
  if (!editorFiles.some((file) => file === id)) return false;
  const file = registrySourcePath(join(site, 'registry', id + '.tsx'));
  return readFileSync(file, 'utf8').includes("from 'lucide-react'");
}

/** The first release with the parts a style is built from. */
function requirement(id: string) {
  if (ownExtensions.some((block) => block.id === id))
    return 'Requires heroui-editor 0.7.0 or later. See ';
  return id === 'basic-editor' || styleIds.some((style) => style === id)
    ? `Requires heroui-editor ${requiredVersion(id)} or later. See `
    : 'Requires the heroui-editor package. See ';
}

export function licensedSource(code: string) {
  return (
    code.trimEnd() +
    '\n\n/*\n' +
    readFileSync(license, 'utf8').trimEnd() +
    '\n*/\n'
  );
}

function registryFile(id: string) {
  const filename = id + '.tsx';
  const file = freeBlocks.some((block) => block.id === id)
    ? publicExamplePath(join(site, 'examples', filename))
    : registrySourcePath(join(site, 'registry', filename));
  return {
    path: 'editor/' + filename,
    type: 'registry:component',
    target: '@components/editor/' + filename,
    content: licensedSource(readFileSync(file, 'utf8')),
  };
}

function registryJson(data: object) {
  return JSON.stringify(data, null, 2) + '\n';
}

export function registryFiles(origin: string) {
  const resources = new Map<string, string>();
  const items = registryItems.map(({ files, ...entry }) => {
    // The host installs HeroUI and the heroui-editor package itself. Never ask
    // a package manager to resolve the registry files' imports as dependencies.
    const item = {
      ...entry,
      dependencies: files.some(usesIcons) ? ['lucide-react'] : [],
      docs: requirement(entry.name) + origin + '/docs/installation',
      files: files.map(registryFile),
    };
    resources.set(
      registryPath(entry.name),
      registryJson({
        $schema: 'https://ui.shadcn.com/schema/registry-item.json',
        ...item,
      })
    );
    return {
      ...item,
      files: item.files.map(({ path, type, target }) => ({
        path,
        type,
        target,
      })),
    };
  });
  resources.set(
    '/r/registry.json',
    registryJson({
      $schema: 'https://ui.shadcn.com/schema/registry.json',
      name: 'heroui-editor',
      homepage: origin,
      items,
    })
  );
  return resources;
}
