import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const library = join(
  dirname(require.resolve('lucide-react/package.json')),
  'dist/esm'
);

/** `Table2` → `table-2`, read from Lucide's own index. */
function readIconNames(): Map<string, string> {
  const index = readFileSync(join(library, 'lucide-react.js'), 'utf8');
  const names = new Map<string, string>();
  for (const [, aliases, file] of index.matchAll(
    /export \{([^}]+)\} from '\.\/icons\/([\w-]+)\.js'/g
  ))
    for (const [, name] of aliases.matchAll(/default as (\w+)/g))
      names.set(name, file);
  return names;
}

const iconNames = readIconNames();

/**
 * Gives every icon a file of its own beside the compiled code. Some bundlers,
 * esbuild among them, split code by file: through Lucide's index, the icons of
 * a menu that nobody has opened land in the first download. Lucide's own icon
 * files cannot be imported directly, because older Node versions reject them.
 */
export function useIconFiles(code: string): {
  code: string;
  icons: Set<string>;
} {
  const icons = new Set<string>();
  const next = code.replace(
    /^import \{([^}]+)\} from ['"]lucide-react['"];?$/gm,
    (_, names: string) =>
      names
        .split(',')
        .map((name) => name.trim())
        .filter(Boolean)
        .map((part) => {
          const [name, alias = name] = part.split(' as ');
          const icon = iconNames.get(name);
          if (!icon) return `import { ${part} } from 'lucide-react';`;
          icons.add(icon);
          return `import ${alias} from './icons/${icon}.js';`;
        })
        .join('\n')
  );
  return { code: next, icons };
}

/** Lucide's file with its license line, on top of the public entry. */
export function iconFile(icon: string): string {
  return readFileSync(join(library, 'icons', `${icon}.js`), 'utf8')
    .replace(
      "import createLucideIcon from '../createLucideIcon.js';",
      "import { createLucideIcon } from 'lucide-react';"
    )
    .replace(/\n\/\/# sourceMappingURL=.*/, '');
}

export function writeIconFiles(directory: string, icons: Iterable<string>) {
  mkdirSync(join(directory, 'icons'), { recursive: true });
  for (const icon of icons)
    writeFileSync(join(directory, 'icons', `${icon}.js`), iconFile(icon));
}
