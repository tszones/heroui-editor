import { gzipSync } from 'node:zlib';
import type { Rollup } from 'vite';
import { coreManifest } from './pack-core.ts';
import { pathOf } from './size-templates.ts';

const root = pathOf(new URL('../', import.meta.url));

/** Bytes of gzip and the code each file still has after packing. */
export type FirstDownload = { bytes: number; modules: Record<string, number> };

// What package.json on npm promises to bundlers; the one in here does not.
const kept = coreManifest().sideEffects.filter((file) => file.endsWith('.js'));
const isKept = (file: string) =>
  kept.includes(
    file.replace(`${root}src/`, './dist/').replace(/\.tsx?$/, '.js')
  );

/** Templates import the package by name; measure what is in this folder. */
const alias = [
  ['heroui-editor/blocks', 'block-editor-entry.ts'],
  ['heroui-editor/reader', 'reader.tsx'],
  ['heroui-editor/runtime', 'runtime.ts'],
  ['heroui-editor', 'index.ts'],
].map(([name, file]) => ({
  find: new RegExp(`^${name}$`),
  replacement: `${root}src/${file}`,
}));
/** What the Playground hands out also names languages and copied styles. */
const pastedAlias = [
  {
    find: /^heroui-editor\/locales\/(.+)$/,
    replacement: `${root}src/locales/$1.ts`,
    customResolver: (id: string) =>
      id.replace(/[^/]+$/, (name) => name.toLowerCase()),
  },
  {
    find: /^@\/components\/editor\/(.+)$/,
    replacement: `${root}site/registry/$1.tsx`,
  },
];

/** Packs entries together and returns what each needs before it shows anything. */
export async function firstDownloads(
  codes: Record<string, string>,
  shared: RegExp
): Promise<Record<string, FirstDownload>> {
  // Only here, so the process that waits stays small.
  const { build } = await import('vite');
  const result = await build({
    configFile: false,
    root,
    logLevel: 'error',
    publicDir: false,
    resolve: { alias: [...alias, ...pastedAlias] },
    plugins: [
      {
        name: 'measured-entry',
        resolveId: (id) => (id in codes ? `\0${id}` : null),
        load: (id) => codes[id.slice(1)] ?? null,
        transform: (_, id) =>
          id.startsWith(`${root}src/`) && /\.tsx?$/.test(id) && !isKept(id)
            ? { moduleSideEffects: false }
            : null,
      },
    ],
    build: {
      write: false,
      target: 'es2022',
      modulePreload: false,
      rollupOptions: {
        input: Object.keys(codes),
        cache: false,
        maxParallelFileOps: 4,
        // Mermaid is only ever drawn later, and packing it takes most of the memory.
        external: (id) => shared.test(id) || id === 'mermaid',
      },
    },
  });
  const { output } = (
    Array.isArray(result) ? result[0] : result
  ) as Rollup.RollupOutput;
  const chunks = new Map(
    output.flatMap((file) =>
      file.type === 'chunk' ? [[file.fileName, file] as const] : []
    )
  );
  return Object.fromEntries(
    [...chunks.values()]
      .filter((chunk) => chunk.isEntry)
      .map((entry) => [
        entry.facadeModuleId?.slice(1),
        reachable(entry, chunks),
      ])
  );
}

function reachable(
  entry: Rollup.OutputChunk,
  chunks: ReadonlyMap<string, Rollup.OutputChunk>
): FirstDownload {
  const first = new Set<Rollup.OutputChunk>();
  const visit = (chunk?: Rollup.OutputChunk) => {
    if (!chunk || first.has(chunk)) return;
    first.add(chunk);
    for (const file of chunk.imports) visit(chunks.get(file));
  };
  visit(entry);

  let bytes = 0;
  const modules: Record<string, number> = {};
  for (const chunk of first) {
    bytes += gzipSync(chunk.code, { level: 9 }).length;
    for (const [file, { renderedLength }] of Object.entries(chunk.modules))
      if (renderedLength > 0) modules[file.replace(root, '')] = renderedLength;
  }
  return { bytes, modules };
}
