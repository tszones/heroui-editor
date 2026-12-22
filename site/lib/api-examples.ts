import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type ApiPage, apiPages } from './api-pages.ts';

const folder = fileURLToPath(new URL('../api/examples/', import.meta.url));

/** One piece of a checked file, and the public names it explains. */
export type ApiExample = { names: string[]; code: string; file: string };

type Import = { name: string; isType: boolean; from: string };

const identifier = (name: string) =>
  new RegExp(`(?<![\\w$.])${name.replaceAll('$', '\\$')}(?![\\w$])`);

function imports(source: string): Import[] {
  const lines = source.matchAll(
    /^import (type )?\{([^}]*)\} from '([^']+)';$/gm
  );
  return [...lines].flatMap(([, isType, names, from]) =>
    names
      .split(',')
      .map((name) => name.trim())
      .filter(Boolean)
      .map((name) => ({
        name: name.replace(/^type /, ''),
        isType: !!isType || name.startsWith('type '),
        from,
      }))
  );
}

/** The import lines this piece needs, so it can be pasted as it is. */
function importLines(code: string, all: Import[]): string[] {
  const groups = new Map<string, Import[]>();
  for (const item of all)
    if (!item.from.startsWith('.') && identifier(item.name).test(code))
      groups.set(item.from, [...(groups.get(item.from) ?? []), item]);
  return [...groups].map(([from, items]) => {
    const onlyTypes = items.every(({ isType }) => isType);
    const names = items.map(({ name, isType }) =>
      isType && !onlyTypes ? `type ${name}` : name
    );
    const line = `import ${onlyTypes ? 'type ' : ''}{ ${names.join(', ')} } from '${from}';`;
    return line.length <= 80
      ? line
      : line
          .replace('{ ', '{\n  ')
          .replaceAll(', ', ',\n  ')
          .replace(' }', ',\n}');
  });
}

function dedent(lines: string[]): string {
  const depth = Math.min(
    ...lines
      .filter((line) => line.trim())
      .map((line) => line.length - line.trimStart().length)
  );
  return lines
    .map((line) => line.slice(depth))
    .join('\n')
    .trim();
}

export function exampleFile(name: string): string {
  const path = join(folder, `${name}.tsx`);
  return existsSync(path) ? path : join(folder, `${name}.ts`);
}

export function examplesIn(file: string): ApiExample[] {
  const source = readFileSync(exampleFile(file), 'utf8');
  const all = imports(source);
  const pieces = source.matchAll(
    /^ *\/\/ #region (.+)\n([\s\S]*?)^ *\/\/ #endregion$/gm
  );
  return [...pieces].map(([, names, body]) => {
    const code = dedent(body.split('\n'));
    const head = importLines(code, all);
    return {
      names: names.trim().split(/\s+/),
      code: [...head, ...(head.length > 0 ? [''] : []), code].join('\n'),
      file: `${file}.tsx`,
    };
  });
}

export function examplesOn(page: ApiPage): ApiExample[] {
  return apiPages[page].flatMap(examplesIn);
}
