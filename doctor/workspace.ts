import { existsSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import { ancestors, readManifest, readText, skipped } from './project.ts';

function workspacePatterns(directory: string) {
  const { workspaces } = readManifest(directory) ?? {};
  const listedThere = Array.isArray(workspaces)
    ? workspaces
    : (workspaces?.packages ?? []);
  const yaml = readText(join(directory, 'pnpm-workspace.yaml')).match(
    /^packages:[^\n]*\n((?:[ \t]*(?:-[^\n]*|#[^\n]*)?\n?)*)/m
  );
  const pnpm = [...(yaml?.[1] ?? '').matchAll(/^\s*-\s*['"]?([^'"\s#]+)/gm)];
  return [...listedThere, ...pnpm.map((match) => match[1] ?? '')];
}

function subdirectories(directory: string) {
  try {
    return readdirSync(directory, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !skipped.test(entry.name))
      .map((entry) => join(directory, entry.name));
  } catch {
    return [];
  }
}

function matching(directory: string, parts: readonly string[]): string[] {
  const [part, ...rest] = parts;
  if (part === undefined) return [directory];
  if (part === '.' || part === '') return matching(directory, rest);
  if (part === '**')
    return [
      ...matching(directory, rest),
      ...subdirectories(directory).flatMap((child) => matching(child, parts)),
    ];
  if (!part.includes('*')) return matching(join(directory, part), rest);
  const pattern = new RegExp(
    `^${part.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`
  );
  return subdirectories(directory)
    .filter((child) => pattern.test(basename(child)))
    .flatMap((child) => matching(child, rest));
}

/** Packages of a multi-package repository, without the root. */
export function workspaceMembers(root: string) {
  const patterns = workspacePatterns(root);
  const find = (pattern: string) => matching(root, pattern.split('/'));
  const excluded = new Set(
    patterns
      .filter((pattern) => pattern.startsWith('!'))
      .flatMap((pattern) => find(pattern.slice(1)))
  );
  const found = patterns
    .filter((pattern) => !pattern.startsWith('!'))
    .flatMap(find);
  return [...new Set(found)].filter(
    (directory) =>
      directory !== root &&
      !excluded.has(directory) &&
      existsSync(join(directory, 'package.json'))
  );
}

/** The repository a package belongs to, or the package itself. */
export function workspaceRoot(directory: string) {
  return (
    ancestors(directory)
      .slice(1)
      .find((above) => workspaceMembers(above).includes(directory)) ?? directory
  );
}
