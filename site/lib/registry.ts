import { readFileSync, realpathSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  dependencies as packageDependencies,
  name as packageName,
} from '../../package.json';
import { freeBlocks } from './block-catalog.ts';
import { styleIds } from './component-styles.ts';
import { inlineChips } from './inline-chips.ts';
import { requiredVersion } from './panel-styles.ts';
import { publicExamplePath } from './public-examples.ts';
import { readyBlocks } from './ready-blocks.ts';
import {
  editorFiles,
  ownExtensions,
  registryItems,
  registryPath,
} from './registry-catalog.ts';
import { isTemplateId } from './template-groups.ts';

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

const importPatterns = [
  /(?:^|\n)[ \t]*import[ \t]+(?:type[ \t]+)?[\w$\s{},*]+?[ \t]+from[ \t]*['"]([^'"]+)['"]/g,
  /(?:^|\n)[ \t]*import[ \t]*['"]([^'"]+)['"]/g,
  /(?:^|\n)[ \t]*export[ \t]+(?:type[ \t]+)?(?:\*(?:[ \t]+as[ \t]+[\w$]+)?|\{[^}]*\})[ \t]+from[ \t]*['"]([^'"]+)['"]/g,
  /\bimport[ \t]*\([ \t]*['"]([^'"]+)['"]/g,
  /\brequire[ \t]*\([ \t]*['"]([^'"]+)['"]/g,
];
const reactPeers = new Set(['react', 'react-dom']);
/** Packages the copied files may ask for, in a stable order with core packages first. */
const dependencyOrder = [
  packageName,
  '@heroui/react',
  '@heroui/styles',
  'react-aria-components',
  'lucide-react',
  '@internationalized/date',
];
const importablePackages = new Set([
  packageName,
  ...Object.keys(packageDependencies),
]);

function registrySourceFile(id: string) {
  const filename = id + '.tsx';
  return freeBlocks.some((block) => block.id === id)
    ? publicExamplePath(join(site, 'examples', filename))
    : registrySourcePath(join(site, 'registry', filename));
}

function packageFromSpecifier(specifier: string) {
  if (/^(?:\.|\/|#|node:|https?:)/.test(specifier)) return;
  const parts = specifier.split('/');
  return specifier.startsWith('@')
    ? parts.slice(0, 2).join('/')
    : parts[0];
}

function dependencyName(specifier: string) {
  const at = specifier.indexOf('@', 1);
  return at === -1 ? specifier : specifier.slice(0, at);
}

/** Every package the files import directly, without React itself or a version. */
function packagesOf(ids: readonly string[]): string[] {
  const found = new Set<string>();
  for (const id of ids) {
    const source = readFileSync(registrySourceFile(id), 'utf8');
    for (const pattern of importPatterns)
      for (const [, specifier] of source.matchAll(pattern)) {
        const name = packageFromSpecifier(specifier);
        if (
          name &&
          importablePackages.has(name) &&
          !reactPeers.has(name)
        )
          found.add(name);
      }
  }
  return [...found].sort((left, right) => {
    const leftRank = dependencyOrder.indexOf(left);
    const rightRank = dependencyOrder.indexOf(right);
    if (leftRank !== -1 || rightRank !== -1)
      return (
        (leftRank === -1 ? dependencyOrder.length : leftRank) -
        (rightRank === -1 ? dependencyOrder.length : rightRank)
      );
    return left.localeCompare(right);
  });
}

/**
 * A style belongs to an editor that is there already. A template can be the
 * first thing in a project, so it brings the packages and their styles. With
 * `extends: none`, `shadcn init` leaves out its own theme, whose variables have
 * the names of HeroUI's and other meanings.
 */
const templateHost = {
  extends: 'none',
  css: {
    '@import "@heroui/styles"': {},
    '@import "heroui-editor/styles.css"': {},
  },
};
/** These files are written for the newest editor, which is on npm before them. */
export const templatePackages = [
  '@heroui/react@^3.2.9',
  '@heroui/styles@^3.2.9',
  'heroui-editor',
];

/** The first release with the parts a style is built from. */
function requirement(id: string) {
  if (isTemplateId(id))
    return 'In a new app, keep only the imports in your stylesheet: its starter colors would replace those of HeroUI. Every template: ';
  if (inlineChips.some((chip) => chip.id === id))
    return 'Requires heroui-editor 0.11.0 or later. See ';
  if (id === 'block-contents')
    return 'Requires heroui-editor 0.11.0 or later. See ';
  if (readyBlocks.some((block) => block.id === id))
    return 'Requires heroui-editor 0.10.0 or later. See ';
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
  return {
    path: 'editor/' + filename,
    type: 'registry:component',
    target: '@components/editor/' + filename,
    content: licensedSource(readFileSync(registrySourceFile(id), 'utf8')),
  };
}

function registryJson(data: object) {
  return JSON.stringify(data, null, 2) + '\n';
}

export function registryFiles(origin: string) {
  const resources = new Map<string, string>();
  const items = registryItems.map(({ files, ...entry }) => {
    // Next to an editor, the host has chosen the versions of HeroUI and
    // heroui-editor. Only a template names them.
    const isTemplate = isTemplateId(entry.name);
    const imports = packagesOf(files);
    const declared = new Set(
      (isTemplate ? templatePackages : []).map(dependencyName)
    );
    const item = {
      ...entry,
      ...(isTemplate ? templateHost : {}),
      dependencies: [
        ...(isTemplate ? templatePackages : []),
        ...imports.filter((name) => !declared.has(name)),
      ],
      docs:
        requirement(entry.name) +
        origin +
        (isTemplate ? '/templates' : '/docs/installation'),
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
