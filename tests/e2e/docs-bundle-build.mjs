import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

const root =
  process.env.DOCS_BUNDLE_BUILD_ROOT ??
  fileURLToPath(new URL('../../', import.meta.url));
const output = resolve(
  process.env.DOCS_BUNDLE_BUILD_OUTPUT ?? '/tmp/docs-bundle-build'
);
const vitePath = join(root, 'node_modules/vite/dist/node/index.js');
const { build } = await import(pathToFileURL(vitePath).href);
await mkdir(output, { recursive: true });
process.chdir(root);

function normalize(id) {
  return id
    .replace(/^.*\/node_modules\//, 'node_modules/')
    .replace(/^.*\/packages\/heroui-editor\//, '');
}

await build({
  configFile: join(root, 'vite.config.ts'),
  build: { outDir: join(output, 'dist') },
  plugins: [
    {
      name: 'docs-bundle-measurements',
      async generateBundle(_options, bundle) {
        const chunks = Object.values(bundle)
          .filter((item) => item.type === 'chunk')
          .map((chunk) => ({
            file: chunk.fileName,
            entry: chunk.isEntry,
            decoded: Buffer.byteLength(chunk.code),
            gzip: gzipSync(chunk.code).length,
            imports: chunk.imports,
            dynamicImports: chunk.dynamicImports,
            modules: Object.entries(chunk.modules)
              .map(([id, module]) => ({
                id: normalize(id),
                rendered: module.renderedLength,
              }))
              .sort((left, right) => right.rendered - left.rendered),
          }));
        await writeFile(
          join(output, 'chunks.json'),
          JSON.stringify(chunks, null, 2)
        );
      },
    },
  ],
});
