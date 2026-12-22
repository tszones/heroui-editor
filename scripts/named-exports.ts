/**
 * Next.js with webpack rejects `export *` in a module marked 'use client'.
 * Spell the names out in the compiled entry; the source keeps its groups.
 */
export function nameExports(code: string, read: (path: string) => string) {
  return code.replace(
    /^export \* from ["']([^"']+)["'];$/gm,
    (_, path: string) => {
      const names: string[] = [];
      const rest = read(path)
        .replace(/\/\*[\s\S]*?\*\/|^\/\/.*$/gm, '')
        .replace(
          /^export \{([^}]*)\} from ["'][^"']+["'];$/gm,
          (_line, list: string) => {
            for (const item of list.split(','))
              if (item.trim()) names.push(item.trim().replace(/^.* as /, ''));
            return '';
          }
        );
      // Anything else could be an export this would silently drop.
      if (rest.trim() || !names.length)
        throw new Error(`${path} must only contain "export { … } from" lines`);
      return `export { ${names.join(', ')} } from "${path}";`;
    }
  );
}
