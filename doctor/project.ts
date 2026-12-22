import {
  existsSync,
  readdirSync,
  readFileSync,
  realpathSync,
  statSync,
} from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { workspaceRoot } from './workspace.ts';

export type Manifest = {
  name?: string;
  version?: string;
  packageManager?: string;
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  workspaces?: string[] | { packages?: string[] };
};
export type Framework =
  | 'next'
  | 'react-router'
  | 'tanstack-start'
  | 'astro'
  | 'vite'
  | 'unknown';
export type PackageManager = 'npm' | 'pnpm' | 'yarn' | 'bun';
export type Installed = {
  directory: string;
  version: string;
  manifest: Manifest;
};
export type Project = {
  directory: string;
  /** Root of the multi-package repository, or the project itself. */
  root: string;
  manifest: Manifest;
  framework: Framework;
  manager: PackageManager;
  /** Source and style files, without packages and build output. */
  files: string[];
};

export const skipped =
  /^(node_modules|dist|build|out|output|coverage|public|vendor|storybook-static|\..*)$/;
const sources = /\.([cm]?[jt]sx?|astro|mdx|css|html)$/;
const maxFiles = 6000;

export function readText(file: string) {
  try {
    return readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  } catch {
    return '';
  }
}

export function readManifest(directory: string): Manifest | undefined {
  try {
    const data = JSON.parse(readText(join(directory, 'package.json')));
    return data && typeof data === 'object' ? data : undefined;
  } catch {
    return undefined;
  }
}

/** The directory and everything above it. */
export function ancestors(directory: string) {
  const all = [directory];
  for (let at = directory; dirname(at) !== at; at = dirname(at))
    all.push(dirname(at));
  return all;
}

export function listed(manifest: Manifest, name: string) {
  return manifest.dependencies?.[name] ?? manifest.devDependencies?.[name];
}

/** The copy that code in `from` loads, found the way Node.js finds it. */
export function findInstalled(
  from: string,
  name: string
): Installed | undefined {
  for (const directory of ancestors(from)) {
    const found = join(directory, 'node_modules', name);
    const manifest = readManifest(found);
    if (manifest?.version)
      return {
        directory: realpathSync(found),
        version: manifest.version,
        manifest,
      };
  }
}

export function nearestPackage(directory: string) {
  return ancestors(directory).find((above) =>
    existsSync(join(above, 'package.json'))
  );
}

export function findFramework(manifest: Manifest): Framework {
  const has = (name: string) => listed(manifest, name) !== undefined;
  if (has('next')) return 'next';
  if (has('astro')) return 'astro';
  if (has('@tanstack/react-start')) return 'tanstack-start';
  if (has('@react-router/dev')) return 'react-router';
  return has('vite') ? 'vite' : 'unknown';
}

const lockFiles: [string, PackageManager][] = [
  ['bun.lock', 'bun'],
  ['bun.lockb', 'bun'],
  ['pnpm-lock.yaml', 'pnpm'],
  ['yarn.lock', 'yarn'],
  ['package-lock.json', 'npm'],
  ['npm-shrinkwrap.json', 'npm'],
];

function findManager(directory: string, root: string): PackageManager {
  for (const place of [directory, root]) {
    const named = readManifest(place)?.packageManager?.split('@')[0];
    const lock = lockFiles.find(([file]) => existsSync(join(place, file)));
    if (named === 'pnpm' || named === 'yarn' || named === 'bun') return named;
    if (lock) return lock[1];
  }
  return 'npm';
}

function sourceFiles(directory: string) {
  const files: string[] = [];
  const visit = (at: string) => {
    let entries: ReturnType<typeof readEntries> = [];
    try {
      entries = readEntries(at);
    } catch {}
    for (const entry of entries) {
      if (files.length >= maxFiles) return;
      const path = join(at, entry.name);
      if (entry.isDirectory()) {
        // Another package answers for itself.
        if (
          !skipped.test(entry.name) &&
          !existsSync(join(path, 'package.json'))
        )
          visit(path);
      } else if (sources.test(entry.name) && !entry.name.endsWith('.d.ts'))
        files.push(path);
    }
  };
  visit(directory);
  return files;
}

function readEntries(directory: string) {
  return readdirSync(directory, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : 1
  );
}

export function readProject(directory: string): Project {
  const manifest = readManifest(directory) ?? {};
  const root = workspaceRoot(directory);
  return {
    directory,
    root,
    manifest,
    framework: findFramework(manifest),
    manager: findManager(directory, root),
    files: sourceFiles(directory),
  };
}

/** Yarn Plug'n'Play keeps packages in archives, so there is nothing to read. */
export function hasNoPackageFolder({ directory, root }: Project) {
  return [directory, root].some((place) => existsSync(join(place, '.pnp.cjs')));
}

export function isFile(path: string) {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

/** With forward slashes on every system, so output can be compared. */
export function shortPath(from: string, path: string) {
  return relative(from, path).replaceAll('\\', '/') || '.';
}
