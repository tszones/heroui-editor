import { join } from 'node:path';
import {
  checkEditorVersion,
  checkReactDom,
  checkVersions,
} from './check-versions.ts';
import { addCommand, command, manifestLine } from './commands.ts';
import { configs, readConfig } from './configs.ts';
import { type SourceFile, withoutScriptComments } from './modules.ts';
import type { Problem } from './problem.ts';
import {
  findInstalled,
  hasNoPackageFolder,
  type Installed,
  listed,
  type Project,
  readManifest,
  readText,
  shortPath,
} from './project.ts';
import { compareVersions } from './versions.ts';

function usesEditor(sources: readonly SourceFile[]) {
  return sources.some(({ imports }) =>
    imports.some(({ path }) => /^heroui-editor(\/|$)/.test(path))
  );
}

function checkPlace(
  project: Project,
  sources: readonly SourceFile[]
): Problem[] {
  if (listed(project.manifest, 'heroui-editor') !== undefined) return [];
  const at = { file: join(project.directory, 'package.json'), line: 1 };
  const words = addCommand(
    project,
    'heroui-editor',
    '@heroui/react',
    '@heroui/styles'
  );
  const atRoot =
    project.root !== project.directory &&
    listed(readManifest(project.root) ?? {}, 'heroui-editor') !== undefined;
  if (atRoot && usesEditor(sources))
    return [
      {
        ...at,
        id: 'wrong-place',
        severity: 'error',
        values: {
          app: shortPath(project.root, project.directory),
          command: words,
        },
      },
    ];
  return [
    {
      ...at,
      id: 'not-installed',
      severity: 'error',
      values: { command: words },
    },
  ];
}

/** The `app` folder of Next.js always runs on the React inside Next.js. */
function usesOwnReact({ directory, framework, files }: Project) {
  return (
    framework === 'next' &&
    !files.some((file) => /^(src\/)?pages\//.test(shortPath(directory, file)))
  );
}

/** One version for both packages, in the place that can lead to one copy. */
function oneReact(project: Project, own: string, theirs: string) {
  const fits = compareVersions(theirs, '19.0.0') >= 0;
  const version = fits ? theirs : own;
  const place = fits ? project : { ...project, directory: project.root };
  return addCommand(place, `react@${version}`, `react-dom@${version}`);
}

/** Vite uses one copy for both when `resolve.dedupe` or a plugin says so. */
function mergesReact({ directory }: Project) {
  const config = readConfig(directory, configs.vite).text;
  const plugin = findInstalled(directory, '@vitejs/plugin-react');
  const code = ['index.js', 'index.mjs'].map((name) =>
    plugin ? readText(join(plugin.directory, 'dist', name)) : ''
  );
  return /\bdedupe\b/.test(withoutScriptComments(config) + code.join(''));
}

/** Another package of the app, such as MDXEditor, that is built on Lexical. */
function otherEditor({ directory, manifest }: Project) {
  return Object.keys({
    ...manifest.dependencies,
    ...manifest.devDependencies,
  }).some((name) => {
    if (/^(@lexical\/.*|heroui-editor)$/.test(name)) return false;
    const { dependencies, peerDependencies } =
      findInstalled(directory, name)?.manifest ?? {};
    return !!(dependencies?.lexical ?? peerDependencies?.lexical);
  });
}

/** Two copies do not share state, so parts of the page cannot see each other. */
function checkCopies(
  project: Project,
  editor: Installed,
  sources: readonly SourceFile[]
): Problem[] {
  const problems: Problem[] = [];
  const compare = (name: string, id: Problem['id'], mixed: boolean) => {
    const own = findInstalled(project.directory, name);
    const theirs = findInstalled(editor.directory, name);
    if (!own || !theirs || own.directory === theirs.directory) return;
    problems.push({
      ...manifestLine(project, name),
      id,
      severity: mixed ? 'error' : 'warning',
      values: {
        name,
        own: own.version,
        theirs: theirs.version,
        ownPath: shortPath(process.cwd(), own.directory),
        theirPath: shortPath(process.cwd(), theirs.directory),
        command:
          name === 'react'
            ? oneReact(project, own.version, theirs.version)
            : addCommand(project, `${name}@${theirs.version}`),
      },
    });
  };
  if (!mergesReact(project) && !usesOwnReact(project))
    compare('react', 'duplicate-react', true);
  // An app may keep an older Lexical for another editor, but not for this one.
  const mixed = sources.some(
    ({ imports }) =>
      imports.some(({ path }) => /^@?lexical(\/|$)/.test(path)) &&
      imports.some(({ path }) => /^heroui-editor(\/|$)/.test(path))
  );
  if (
    listed(project.manifest, 'lexical') !== undefined &&
    (mixed || !otherEditor(project))
  )
    compare('lexical', 'duplicate-lexical', mixed);
  return problems;
}

function checkHeroui(project: Project): Problem[] {
  const names = ['@heroui/react', '@heroui/styles'].filter(
    (name) =>
      listed(project.manifest, name) === undefined &&
      !findInstalled(project.directory, name)
  );
  if (!names.length) return [];
  return [
    {
      ...manifestLine(project, 'dependencies'),
      id: 'heroui-missing',
      severity: 'error',
      values: {
        name: names.join(', '),
        command: addCommand(project, ...names.map((name) => `${name}@latest`)),
      },
    },
  ];
}

export function checkPackages(
  project: Project,
  sources: readonly SourceFile[]
): Problem[] {
  const place = checkPlace(project, sources);
  const editor = findInstalled(project.directory, 'heroui-editor');
  // The command that adds the editor adds HeroUI as well.
  const heroui = place.length ? [] : checkHeroui(project);
  const problems = [...place, ...heroui, ...checkVersions(project, editor)];
  if (editor)
    return [
      ...problems,
      ...checkReactDom(project),
      ...checkEditorVersion(project, editor),
      ...checkCopies(project, editor, sources),
    ];
  if (place.length || hasNoPackageFolder(project)) return problems;
  const missing: Problem = {
    ...manifestLine(project, 'heroui-editor'),
    id: 'not-downloaded',
    severity: 'error',
    values: { command: command(project, `${project.manager} install`) },
  };
  return [missing, ...problems];
}
