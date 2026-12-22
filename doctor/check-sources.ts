import { dirname, join } from 'node:path';
import { addCommand } from './commands.ts';
import {
  readImports,
  resolveImport,
  type SourceFile,
  withoutScriptComments,
} from './modules.ts';
import type { Problem } from './problem.ts';
import {
  findInstalled,
  type Installed,
  type Project,
  readText,
  shortPath,
} from './project.ts';

function lineAtMatch(text: string, index: number) {
  return text.slice(0, index).split('\n').length;
}

/** Names a compiled entry exports, or undefined when that is not certain. */
function exportedNames(entry: string) {
  const names = new Set<string>();
  let certain = true;
  const visit = (file: string, seen: string[]) => {
    const code = withoutScriptComments(readText(file));
    if (!code || seen.includes(file)) {
      certain &&= Boolean(code);
      return;
    }
    for (const [, list = ''] of code.matchAll(/\bexport\s*\{([^}]*)\}/g))
      for (const item of list.split(',')) {
        const name = item
          .trim()
          .split(/\s+as\s+/)
          .at(-1);
        if (name) names.add(name);
      }
    const declared =
      /\bexport\s+(?:async\s+)?(?:const|let|function\*?|class)\s+([\w$]+)/g;
    for (const [, name = ''] of code.matchAll(declared)) names.add(name);
    for (const { 1: path = '' } of code.matchAll(
      /\bexport\s*\*\s*from\s*["']([^"']+)["']/g
    ))
      if (path.startsWith('.'))
        visit(join(dirname(file), path), [...seen, file]);
      else certain = false;
  };
  visit(entry, []);
  return certain ? names : undefined;
}

/** A copied component can need parts that the installed package has not yet. */
function checkComponents(
  project: Project,
  editor: Installed,
  sources: readonly SourceFile[]
): Problem[] {
  const { exports = {} } = editor.manifest as {
    exports?: Record<string, { import?: string } | string>;
  };
  const known = new Map<string, Set<string> | undefined>();
  const namesOf = (path: string) => {
    if (!known.has(path)) {
      const target = exports[path.replace('heroui-editor', '.')];
      const entry = typeof target === 'string' ? target : target?.import;
      known.set(
        path,
        entry?.endsWith('.js')
          ? exportedNames(join(editor.directory, entry))
          : undefined
      );
    }
    return known.get(path);
  };
  return sources.flatMap(({ file, imports }) =>
    imports.flatMap(({ path, names, line }): Problem[] => {
      if (!/^heroui-editor(\/|$)/.test(path) || path.endsWith('.css'))
        return [];
      const exported = namesOf(path);
      if (!exported) return [];
      const missing = names.filter(({ name }) => !exported.has(name));
      if (!missing.length) return [];
      return [
        {
          id: 'component-too-new',
          severity: 'error',
          file,
          line,
          values: {
            names: missing.map(({ name }) => name).join(', '),
            found: editor.version,
            command: addCommand(project, 'heroui-editor@latest'),
          },
        },
      ];
    })
  );
}

/** Up to the end of a tag. A `>` inside quotes or braces does not end it. */
const attributes =
  '((?:"[^"]*"|\'[^\']*\'|\\{(?:[^{}]|\\{[^{}]*\\})*\\}|[^>{"\'])*)';

/** Astro pages: which of their components show the editor. */
function checkAstroPage(
  project: Project,
  { file, imports }: SourceFile
): Problem[] {
  const text = readText(file);
  const code = withoutScriptComments(text);
  const direct = imports.find(
    ({ path, names }) => path === 'heroui-editor' && names.length > 0
  );
  if (direct)
    return [
      {
        id: 'astro-direct-import',
        severity: 'error',
        file,
        line: direct.line,
      },
    ];
  const editors = imports.flatMap(({ path, names }) => {
    const target = resolveImport(project, file, path);
    const holds =
      target &&
      /\.[jt]sx$/.test(target) &&
      readImports(readText(target)).some(
        ({ path: used, names: parts }) =>
          used === 'heroui-editor' &&
          parts.some(({ name }) => /^[A-Z]/.test(name))
      );
    return holds ? names.map(({ local }) => local) : [];
  });
  const problems: Problem[] = [];
  let shown = false;
  for (const name of editors)
    for (const match of code.matchAll(
      new RegExp(`<${name.replaceAll('$', '\\$')}(?=[\\s/>])${attributes}`, 'g')
    )) {
      shown = true;
      if (!/\bclient:/.test(match[1] ?? ''))
        problems.push({
          id: 'astro-client',
          severity: 'error',
          file,
          line: lineAtMatch(code, match.index),
          values: { name },
        });
    }
  // A layout may bring the head, so only a page without one is certain.
  const alone = !imports.some(({ path }) => path.endsWith('.astro'));
  const isPage = shortPath(project.directory, file).startsWith('src/pages/');
  if (shown && alone && isPage && !/<head[\s>]/.test(code))
    problems.push({ id: 'astro-head', severity: 'error', file, line: 1 });
  return problems;
}

export function checkSources(
  project: Project,
  sources: readonly SourceFile[]
): Problem[] {
  const editor = findInstalled(project.directory, 'heroui-editor');
  return [
    ...(editor ? checkComponents(project, editor, sources) : []),
    ...sources
      .filter(({ file }) => file.endsWith('.astro'))
      .flatMap((source) => checkAstroPage(project, source)),
  ];
}
