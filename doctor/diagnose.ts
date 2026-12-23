import { checkPackages } from './check-packages.ts';
import { checkSources } from './check-sources.ts';
import { checkStyles } from './check-styles.ts';
import { readSources } from './modules.ts';
import type { Problem, ProblemId } from './problem.ts';
import {
  findInstalled,
  listed,
  nearestPackage,
  type Project,
  readManifest,
  readProject,
} from './project.ts';

import { workspaceMembers } from './workspace.ts';

export type Diagnosis = { project: Project; problems: Problem[] };

/** Without the right packages, what the styles look like says nothing. */
const first: ProblemId[] = [
  'empty-package',
  'not-installed',
  'wrong-place',
  'not-downloaded',
];

function diagnose(project: Project): Diagnosis {
  const sources = readSources(project);
  const problems = [
    ...checkPackages(project, sources),
    ...checkStyles(project, sources),
    ...checkSources(project, sources),
  ];
  const rank = ({ id, severity }: Problem) =>
    first.includes(id) ? 0 : severity === 'error' ? 1 : 2;
  return { project, problems: problems.sort((a, b) => rank(a) - rank(b)) };
}

/**
 * The app in this folder. At the top of a multi-package repository, every app
 * that uses the editor, and the root itself when nothing else does.
 */
export function diagnoseFolder(folder: string): Diagnosis[] | undefined {
  const directory = nearestPackage(folder);
  if (!directory) return undefined;
  const members = workspaceMembers(directory).map(readProject);
  const root = readProject(directory);
  if (!members.length) return [diagnose(root)];
  const using = members.filter(
    (member) =>
      listed(member.manifest, 'heroui-editor') !== undefined ||
      readSources(member).some(({ imports }) =>
        imports.some(({ path }) => /^heroui-editor(\/|$)/.test(path))
      )
  );
  const own = root.framework !== 'unknown' || !using.length ? [root] : [];
  return [...own, ...using].map(diagnose);
}

export function editorVersion({ directory }: Project) {
  return (
    findInstalled(directory, 'heroui-editor')?.version ??
    listed(readManifest(directory) ?? {}, 'heroui-editor')
  );
}
