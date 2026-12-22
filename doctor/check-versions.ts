import { addCommand, manifestLine } from './commands.ts';
import type { Problem } from './problem.ts';
import {
  findInstalled,
  type Installed,
  listed,
  type Project,
} from './project.ts';
import { compareVersions, mayInstall, satisfies } from './versions.ts';

/** What the newest editor needs. An installed one names its own ranges. */
const newestNeeds: Record<string, string> = {
  react: '^19.0.0',
  '@heroui/react': '^3.0.0',
  '@heroui/styles': '^3.0.0',
  tailwindcss: '>=4.0.0',
};

export function checkVersions(
  project: Project,
  editor: Installed | undefined
): Problem[] {
  const needs = { ...newestNeeds, ...editor?.manifest.peerDependencies };
  const problems: Problem[] = [];
  const check = (
    name: string,
    id: Problem['id'],
    missing?: Problem['id'] | false
  ) => {
    const needed = needs[name] ?? '';
    const declared = listed(project.manifest, name);
    const installed = findInstalled(project.directory, name);
    const values = {
      name,
      needed: needed.replace(/^\D+/, ''),
      found: installed?.version ?? declared ?? '',
      command: addCommand(project, `${name}@latest`),
    };
    if (declared === undefined && !installed) {
      if (missing)
        problems.push({
          ...manifestLine(project, 'dependencies'),
          id: missing,
          severity: 'error',
          values,
        });
      return;
    }
    const fits = installed
      ? satisfies(installed.version, needed)
      : mayInstall(declared ?? '', needed);
    if (!fits)
      problems.push({
        ...manifestLine(project, name),
        id,
        severity: 'error',
        values,
      });
  };
  check('react', 'react-version');
  check('@heroui/react', 'heroui-version');
  check('@heroui/styles', 'heroui-version');
  check('tailwindcss', 'tailwind-version', 'tailwind-missing');
  return problems;
}

export function checkReactDom(project: Project): Problem[] {
  const react = findInstalled(project.directory, 'react');
  const dom = findInstalled(project.directory, 'react-dom');
  if (!react || !dom || react.version === dom.version) return [];
  return [
    {
      ...manifestLine(project, 'react-dom'),
      id: 'react-dom-version',
      severity: 'error',
      values: {
        react: react.version,
        dom: dom.version,
        command: addCommand(project, 'react@latest', 'react-dom@latest'),
      },
    },
  ];
}

/** Bugs that a newer release fixed and that stop the editor from starting. */
export function checkEditorVersion(project: Project, { version }: Installed) {
  if (version.startsWith('0.0.0'))
    return [
      {
        ...manifestLine(project, 'heroui-editor'),
        id: 'empty-package',
        severity: 'error',
        values: {
          found: version,
          command: addCommand(project, 'heroui-editor@latest'),
        },
      } satisfies Problem,
    ];
  const broken =
    project.framework === 'next'
      ? buildsWithWebpack(project) &&
        compareVersions(version, '0.2.0') > 0 &&
        compareVersions(version, '0.5.0') <= 0
      : compareVersions(version, '0.2.0') <= 0;
  if (!broken) return [];
  const problem: Problem = {
    ...manifestLine(project, 'heroui-editor'),
    id: 'editor-version',
    severity: 'error',
    values: {
      found: version,
      command: addCommand(project, 'heroui-editor@latest'),
    },
  };
  return [problem];
}

/** Next.js builds with Turbopack from version 16 on, unless a flag says so. */
export function buildsWithWebpack(project: Project) {
  const build = project.manifest.scripts?.build ?? '';
  const version =
    findInstalled(project.directory, 'next')?.version ??
    listed(project.manifest, 'next') ??
    '';
  if (!/\d/.test(version)) return /--webpack/.test(build);
  return compareVersions(version, '16.0.0') < 0
    ? !/--turbo/.test(build)
    : /--webpack/.test(build);
}
