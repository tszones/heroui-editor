import { join } from 'node:path';
import {
  findInstalled,
  isFile,
  type Project,
  readText,
  shortPath,
} from './project.ts';

export type ModuleImport = {
  path: string;
  /** Names as the module exports them, without types. `default` included. */
  names: { name: string; local: string }[];
  line: number;
};

/** Blank out comments, keeping lines. Text in quotes stays as it is. */
export function withoutScriptComments(source: string) {
  return source.replace(
    /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\[\s\S]|[^`\\])*`)|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|(^|[^:\\])\/\/[^\n]*/gm,
    (match, text, before) =>
      text ??
      (before ?? '') + match.slice((before ?? '').length).replace(/[^\n]/g, ' ')
  );
}

function namedImports(clause: string) {
  const names: { name: string; local: string }[] = [];
  const list = clause.match(/\{([^}]*)\}/)?.[1] ?? '';
  for (const item of list.split(',')) {
    const [name, local] = item.trim().split(/\s+as\s+/);
    if (name && !/^type\s/.test(name))
      names.push({ name, local: local ?? name });
  }
  const first = clause.replace(/\{[^}]*\}/, '').match(/^\s*([\w$]+)/)?.[1];
  return first ? [...names, { name: 'default', local: first }] : names;
}

/** Text with spaces is no module path, but it can be a code sample. */
function withoutSamples(code: string) {
  return code.replace(
    /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\[\s\S]|[^`\\])*`/g,
    (text) => (/\s/.test(text) ? text.replace(/[^\n]/g, ' ') : text)
  );
}

export function readImports(source: string): ModuleImport[] {
  const code = withoutSamples(withoutScriptComments(source));
  const imports: ModuleImport[] = [];
  const statement =
    /(?<![\w$.])(?:(import|export)\s+(type\s+)?(?=[\w${*])([^'"`;()=]*?)\s*from\s*|import\s*\(?\s*|require\(\s*)(['"])([^'"\n]+)\4/g;
  for (const match of code.matchAll(statement)) {
    const [, keyword, typeOnly, clause = '', , path = ''] = match;
    if (typeOnly) continue;
    // `import X, * as Y` and `export *` name nothing that could be missing.
    const named = keyword === 'export' ? clause.replace(/^[^{]*/, '') : clause;
    imports.push({
      path,
      names: namedImports(named),
      line: code.slice(0, match.index + match[0].length).split('\n').length,
    });
  }
  return imports;
}

/** `@scope/name/file.css` becomes the package name and `file.css`. */
export function packageOf(path: string) {
  const [first = '', second = '', ...rest] = path.split('/');
  return first.startsWith('@')
    ? { name: `${first}/${second}`, file: rest.join('/') }
    : { name: first, file: [second, ...rest].filter(Boolean).join('/') };
}

function exportedFile(exports: unknown, file: string): string | undefined {
  if (typeof exports === 'string') return file ? undefined : exports;
  if (!exports || typeof exports !== 'object') return undefined;
  for (const [key, value] of Object.entries(exports)) {
    const [start = '', end] = key.split('*');
    const name = `./${file}`;
    const found =
      end === undefined
        ? key === name || (!file && key === '.')
        : name.startsWith(start) && name.endsWith(end);
    if (!found) continue;
    const target = targetOf(value);
    const middle = name.slice(start.length, name.length - (end ?? '').length);
    return end === undefined ? target : target?.replace('*', middle);
  }
}

function targetOf(value: unknown): string | undefined {
  if (typeof value === 'string') return value;
  if (!value || typeof value !== 'object') return undefined;
  for (const [key, inner] of Object.entries(value))
    if (/^(style|import|default)$/.test(key)) {
      const found = targetOf(inner);
      if (found) return found;
    }
}

const endings = [
  '',
  '.tsx',
  '.ts',
  '.jsx',
  '.js',
  '.css',
  '/index.tsx',
  '/index.ts',
  '/index.js',
  '/index.css',
];

function firstFile(path: string) {
  // TypeScript sources may name the file that they compile to.
  const typed = path.replace(/\.js(x?)$/, '.ts$1');
  return [...endings.map((ending) => path + ending), typed, `${typed}x`].find(
    isFile
  );
}

/** The file an import in `from` loads, or undefined when that is not certain. */
export function resolveImport(project: Project, from: string, target: string) {
  const path = target.replace(/[?#].*$/, '');
  if (path.startsWith('.')) return firstFile(join(from, '..', path));
  if (path.startsWith('/')) return firstFile(join(project.directory, path));
  const { name, file } = packageOf(path);
  const installed = /^[@~#]$/.test(name.split('/')[0] ?? '')
    ? undefined
    : findInstalled(from, name);
  if (installed) {
    const { exports } = installed.manifest as { exports?: unknown };
    const inside = exportedFile(exports, file) ?? file;
    return inside ? firstFile(join(installed.directory, inside)) : undefined;
  }
  // An alias such as `@/styles/app.css`: the project file with that ending.
  const ending = path.replace(/^[^/]*\//, '/');
  const matches = project.files.filter((candidate) =>
    endings.some((extra) =>
      `/${shortPath(project.directory, candidate)}`.endsWith(ending + extra)
    )
  );
  return matches.length === 1 ? matches[0] : undefined;
}

export type SourceFile = { file: string; imports: ModuleImport[] };

/** Vite starts from HTML pages. Elsewhere, and beside them, they are another site. */
function isPageOfApp({ directory, framework }: Project, file: string) {
  if (framework !== 'vite' && framework !== 'unknown') return false;
  return (
    !shortPath(directory, file).includes('/') ||
    /<script[^>]*\btype\s*=\s*["']?module/.test(readText(file))
  );
}

/** Every script, page and component of the project with what it imports. */
export function readSources(project: Project): SourceFile[] {
  return project.files
    .filter((file) => !file.endsWith('.css'))
    .filter((file) => !file.endsWith('.html') || isPageOfApp(project, file))
    .map((file) => {
      const text = readText(file);
      if (!file.endsWith('.html')) return { file, imports: readImports(text) };
      const code = withoutScriptComments(text);
      const links = [...code.matchAll(/\bhref\s*=\s*["']([^"']+\.css)["']/g)];
      return {
        file,
        imports: links.map((match) => ({
          path: (match[1] ?? '').replace(/^(?![./])/, './'),
          names: [],
          line: code.slice(0, match.index).split('\n').length,
        })),
      };
    });
}
