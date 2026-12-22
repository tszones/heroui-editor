import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lineOf } from './problem.ts';
import {
  type PackageManager,
  type Project,
  readManifest,
  shortPath,
} from './project.ts';

// Both this folder and the published file are one level below package.json.
export const packageFolder = dirname(dirname(fileURLToPath(import.meta.url)));
export const ownVersion = readManifest(packageFolder)?.version ?? '';

const adds: Record<PackageManager, string> = {
  npm: 'npm install',
  pnpm: 'pnpm add',
  yarn: 'yarn add',
  bun: 'bun add',
};

/** A command to run in the terminal where doctor ran. */
export function command(project: Project, words: string) {
  const inside = shortPath(process.cwd(), project.directory);
  return inside === '.' ? words : `cd ${inside} && ${words}`;
}

/**
 * pnpm 11 and later skip versions younger than a day, even for `@latest`, and
 * can end at the empty 0.0.0-stage. A version in the command prevents that.
 */
export function addCommand(project: Project, ...names: string[]) {
  const pinned = names.map((name) =>
    project.manager === 'pnpm' && /^heroui-editor(@latest)?$/.test(name)
      ? `heroui-editor@${ownVersion}`
      : name
  );
  return command(project, `${adds[project.manager]} ${pinned.join(' ')}`);
}

export function manifestLine(project: Project, name: string) {
  const file = join(project.directory, 'package.json');
  return { file, line: lineOf(file, new RegExp(`"${name}"\\s*:`)) };
}
