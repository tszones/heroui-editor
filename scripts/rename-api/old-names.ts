import { callables, types, values } from './names.ts';

/** Where a name is declared: `export function getBlockText` and the like. */
function moduleOf(name: string, files: ReadonlyMap<string, string>): string {
  const declared = new RegExp(
    `^export (?:async )?(?:function|const|class|type|interface) ${name.replace('$', '\\$')}(?![\\w$])`,
    'm'
  );
  // The `*-exports.ts` files only pass on what another file declares.
  const found = [...files].filter(
    ([file, source]) => !file.endsWith('-exports.ts') && declared.test(source)
  );
  if (found.length === 1) return `./${found[0][0]}`;
  throw new Error(
    `rename-api: ${name} is declared in ${found.length} files of src; the table needs the name the code uses.`
  );
}

/** `src/deprecated-names.ts`: every old name, made from the table. */
export function oldNames(files: ReadonlyMap<string, string>): string {
  const imports = new Map<string, string[]>();
  const add = (name: string, type = '') => {
    const from = moduleOf(name, files);
    imports.set(from, [...(imports.get(from) ?? []), `${type}${name}`]);
  };
  const lines: string[] = [];
  for (const [old, current] of Object.entries(callables)) {
    add(current);
    lines.push(
      `/** @deprecated Use \`${current}\`. */`,
      `export const ${old} = /* @__PURE__ */ renamed('${old}', '${current}', ${current});`
    );
  }
  for (const [old, current] of Object.entries(values)) {
    add(current);
    lines.push(
      `/** @deprecated Use \`${current}\`. */`,
      `export const ${old} = ${current};`
    );
  }
  for (const [old, current] of Object.entries(types)) {
    add(current, 'type ');
    lines.push(
      `/** @deprecated Use \`${current}\`. */`,
      `export type ${old} = ${current};`
    );
  }
  const heads = [...imports].map(
    ([from, names]) => `import { ${names.join(', ')} } from '${from}';`
  );
  return [
    '/** Made by `bun scripts/rename-api.ts`. Change scripts/rename-api/names.ts. */',
    "import { renamed } from './deprecation.ts';",
    ...heads,
    '',
    ...lines,
    '',
  ].join('\n');
}
