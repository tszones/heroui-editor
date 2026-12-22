import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

/** `Modal` → `@heroui/react/modal`, read from HeroUI's own index. */
function readSubpaths(): Map<string, string> {
  const index = readFileSync(require.resolve('@heroui/react'), 'utf8');
  const { exports } = require('@heroui/react/package.json') as {
    exports: Record<string, unknown>;
  };
  const subpaths = new Map<string, string>();
  // The index and `/rac` pass on the same React Aria helpers, such as `useLocale`.
  const helpers = readFileSync(require.resolve('@heroui/react/rac'), 'utf8');
  for (const [, names] of helpers.matchAll(
    /export \{([^}]+)\} from 'react-aria-components'/g
  ))
    for (const name of names.split(','))
      subpaths.set(name.trim(), '@heroui/react/rac');
  for (const [, names, folder] of index.matchAll(
    /export \{([^}]+)\} from '\.\/components\/([\w-]+)\//g
  )) {
    if (!(`./${folder}` in exports)) continue;
    for (const name of names.split(','))
      subpaths.set(name.trim(), `@heroui/react/${folder}`);
  }
  return subpaths;
}

const subpaths = readSubpaths();

/**
 * Points compiled imports at one component each. Some bundlers, esbuild among
 * them, split code by file: with the index in the first download, a component
 * that only a dialog uses lands there too. The source keeps the short import.
 */
export function useHeroUiSubpaths(code: string): string {
  return code.replace(
    /^import \{([^}]+)\} from ['"]@heroui\/react['"];?$/gm,
    (statement, names: string) => {
      const groups = new Map<string, string[]>();
      for (const part of names.split(',').map((name) => name.trim())) {
        if (!part) continue;
        const path = subpaths.get(part.split(' as ')[0]) ?? '@heroui/react';
        groups.set(path, [...(groups.get(path) ?? []), part]);
      }
      return groups.size === 0
        ? statement
        : [...groups]
            .map(
              ([path, parts]) =>
                `import { ${parts.join(', ')} } from '${path}';`
            )
            .join('\n');
    }
  );
}
