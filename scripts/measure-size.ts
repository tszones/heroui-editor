/**
 * What a visitor downloads before the page can show anything, per entry, as
 * gzip and without React. Later downloads do not count.
 *
 *   bun run size                      compare with size-baseline.json
 *   bun run size --write              accept today's sizes
 *   bun run size reader --with katex  what one more package would cost
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { gzipSync } from 'node:zlib';
import type { Rollup } from 'vite';
import { coreManifest } from './pack-core.ts';
import { runBun } from './run-bun.ts';
import {
  pathOf,
  templateEntries,
  writeTemplateSizes,
} from './size-templates.ts';

const root = pathOf(new URL('../', import.meta.url));
const script = fileURLToPath(import.meta.url);
const baselineFile = new URL('./size-baseline.json', import.meta.url);

// What package.json on npm promises to bundlers; the one in here does not.
const kept = coreManifest().sideEffects.filter((file) => file.endsWith('.js'));
const isKept = (file: string) =>
  kept.includes(
    file.replace(`${root}src/`, './dist/').replace(/\.tsx?$/, '.js')
  );

const react = /^react(-dom)?(\/|$)/;
const heroUi =
  /^(@heroui\/|react-aria|react-stately|@internationalized\/|tailwind-(variants|merge))/;
const show = (entry: string, name: string) => `
import { createRoot } from 'react-dom/client';
import { createElement } from 'react';
import { ${name} } from '${root}src/${entry}';
createRoot(document.body).render(createElement(${name}));`;

const basic = `
import { createRoot } from 'react-dom/client';
import { createElement } from 'react';
import { BlockEditor, headings, links, lists } from '${root}src/block-editor-entry.ts';
createRoot(document.body).render(createElement(BlockEditor, { blocks: [headings, lists, links] }));`;

const entries = {
  editor: { code: show('index.ts', 'Editor'), shared: react },
  'editor in a HeroUI app': {
    code: show('index.ts', 'Editor'),
    shared: new RegExp(`${react.source}|${heroUi.source}`),
  },
  'headings, lists and links': { code: basic, shared: react },
  'headings, lists and links in a HeroUI app': {
    code: basic,
    shared: new RegExp(`${react.source}|${heroUi.source}`),
  },
  reader: { code: show('reader.tsx', 'DocumentReader'), shared: react },
  ...templateEntries,
};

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

type EntryName = keyof typeof entries;
/** Kilobytes of gzip: the whole download and each package's share of it. */
type Size = { total: number; packages: Record<string, number> };
type Sizes = Record<EntryName, Size>;

const kilobytes = (bytes: number) => Math.round(bytes / 102.4) / 10;

function packageOf(file: string) {
  const name = file.match(/.*node_modules\/((?:@[^/]+\/)?[^/]+)/)?.[1];
  return name ?? 'heroui-editor';
}

async function measure(name: EntryName, extra: string): Promise<Size> {
  // Only here, so the process that waits stays small.
  const { build } = await import('vite');
  const { code, shared } = entries[name];
  const result = await build({
    configFile: false,
    root,
    logLevel: 'error',
    publicDir: false,
    resolve: { alias },
    plugins: [
      {
        name: 'measured-entry',
        resolveId: (id) => (id === 'virtual:entry' ? '\0entry' : null),
        load: (id) => (id === '\0entry' ? extra + code : null),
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
        input: 'virtual:entry',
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
  const first = new Set<Rollup.OutputChunk>();
  const visit = (chunk?: Rollup.OutputChunk) => {
    if (!chunk || first.has(chunk)) return;
    first.add(chunk);
    for (const file of chunk.imports) visit(chunks.get(file));
  };
  visit([...chunks.values()].find((chunk) => chunk.isEntry));

  let bytes = 0;
  let source = 0;
  const lengths: Record<string, number> = {};
  for (const chunk of first) {
    bytes += gzipSync(chunk.code, { level: 9 }).length;
    for (const [file, { renderedLength }] of Object.entries(chunk.modules)) {
      const owner = packageOf(file);
      lengths[owner] = (lengths[owner] ?? 0) + renderedLength;
      source += renderedLength;
    }
  }
  // A package has no gzip size of its own; it gets its part of the whole.
  const packages = Object.entries(lengths)
    .map(([owner, length]) => [owner, kilobytes((length / source) * bytes)])
    .filter(([, size]) => Number(size) >= 0.1)
    .sort((a, b) => Number(b[1]) - Number(a[1]));
  return { total: kilobytes(bytes), packages: Object.fromEntries(packages) };
}

/** One entry in a process of its own: its memory is free before the next one. */
async function measureAlone(name: EntryName, extra?: string): Promise<Size> {
  // Bun collects earlier when it believes the machine is small.
  process.env.BUN_JSC_forceRAMSize ??= '600000000';
  const args = ['--smol', script, name, '--child'];
  if (extra) args.push('--with', extra);
  const output = await runBun(root, ...args);
  return JSON.parse(output.slice(output.indexOf('{"total"')).split('\n')[0]);
}

const readBaseline = (): Sizes =>
  JSON.parse(readFileSync(baselineFile, 'utf8'));

/** Smaller differences come from the bundler and are not worth a stop. */
const tolerance = 1.5;

/** Undefined when the entry still fits; otherwise what grew, largest first. */
function growth(name: string, before: Size | undefined, now: Size) {
  // A new entry has nothing to compare with until it is written down.
  if (!before || now.total <= before.total + tolerance) return;
  const grown = Object.entries(now.packages)
    .map(([owner, size]) => ({
      owner,
      size,
      more: size - (before.packages[owner] ?? 0),
      added: !(owner in before.packages),
    }))
    .filter(({ more }) => more >= 0.3)
    .sort((a, b) => b.more - a.more)
    .map(
      ({ owner, size, more, added }) =>
        `  +${more.toFixed(1)} KB  ${owner} (now ${size} KB${added ? ', new' : ''})`
    );
  return [
    `The first download of "${name}" grew from ${before.total} to ${now.total} KB (gzip):`,
    ...grown,
    'Load it when somebody needs it: knowledge/development/heroui-editor-size.md.',
    'If it has to be there from the start: bun run size --write',
  ].join('\n');
}

if (import.meta.main) {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      write: { type: 'boolean' },
      with: { type: 'string' },
      child: { type: 'boolean' },
    },
  });
  const extra = values.with
    ? `import * as extra from '${values.with}';\nconsole.log(extra);`
    : '';
  const names = (Object.keys(entries) as EntryName[]).filter(
    (name) => !positionals.length || positionals.includes(name)
  );
  if (values.child) {
    process.stdout.write(JSON.stringify(await measure(names[0], extra)));
    process.exit();
  }
  const sizes = {} as Sizes;
  for (const name of names) sizes[name] = await measureAlone(name, values.with);
  if (values.write) {
    const isPart = names.length < Object.keys(entries).length;
    const next = isPart ? { ...readBaseline(), ...sizes } : sizes;
    writeFileSync(baselineFile, `${JSON.stringify(next, null, 2)}\n`);
    writeTemplateSizes(next);
  } else {
    const baseline = readBaseline();
    for (const name of names) {
      const problem = growth(name, baseline[name], sizes[name]);
      if (problem) process.exitCode = 1;
      process.stdout.write(
        `${problem ?? `${name}: ${sizes[name].total} KB (was ${baseline[name]?.total ?? 'not measured'})`}\n`
      );
    }
  }
}
